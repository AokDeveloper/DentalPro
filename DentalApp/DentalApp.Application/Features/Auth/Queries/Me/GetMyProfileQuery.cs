using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Entities;
using DentalApp.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Auth.Queries.Me
{
    public record GetMyProfileQuery : IRequest<MyProfileResponse>;

    public record MyProfileResponse(
        string FullName,
        string Email,
        string? DoctorFullName,
        int PatientCount,
        int UpcomingAppointmentCount,
        int CompletedAppointmentCount
    );

    public class GetMyProfileQueryHandler : IRequestHandler<GetMyProfileQuery, MyProfileResponse>
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public GetMyProfileQueryHandler(UserManager<AppUser> userManager, IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _userManager = userManager;
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<MyProfileResponse> Handle(GetMyProfileQuery request, CancellationToken cancellationToken)
        {
            var userId = _currentUserService.UserId
                ?? throw new UnauthorizedAccessException("Oturum bulunamadı.");
            var user = await _userManager.FindByIdAsync(userId)
                ?? throw new UnauthorizedAccessException("Kullanıcı bulunamadı.");

            // Kullanici bir doktor kaydina bagli degilse (orn. yonetici) sayilar 0 doner
            var doctor = await _context.Doctors
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.AppUserId == user.Id, cancellationToken);

            var patientCount = 0;
            var upcoming = 0;
            var completed = 0;
            if (doctor != null)
            {
                var now = DateTime.UtcNow;
                patientCount = await _context.Patients.CountAsync(p => p.DoctorId == doctor.Id, cancellationToken);
                upcoming = await _context.Appointments.CountAsync(a => a.DoctorId == doctor.Id
                    && a.Status == AppointmentStatus.Planlandı && a.Date >= now, cancellationToken);
                completed = await _context.Appointments.CountAsync(a => a.DoctorId == doctor.Id
                    && a.Status == AppointmentStatus.Tamamlandı, cancellationToken);
            }

            return new MyProfileResponse(
                user.FullName,
                user.Email ?? string.Empty,
                doctor != null ? $"{doctor.FirstName} {doctor.LastName}" : null,
                patientCount,
                upcoming,
                completed);
        }
    }
}
