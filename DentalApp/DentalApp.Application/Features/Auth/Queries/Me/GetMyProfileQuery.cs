using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Auth.Queries.Me
{
    public record GetMyProfileQuery : IRequest<MyProfileResponse>;

    public record MyProfileResponse(
        string FullName,
        string Email,
        string? DoctorFullName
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

            var doctor = await _context.Doctors
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.AppUserId == user.Id, cancellationToken);

            return new MyProfileResponse(
                user.FullName,
                user.Email ?? string.Empty,
                doctor != null ? $"{doctor.FirstName} {doctor.LastName}" : null);
        }
    }
}
