using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Identity;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Users.Commands
{
    /// <summary>
    /// Kullanıcının doktor kaydını açar, kullanıcıya bağlar, doktor rolünü verir ve girişine izin verir.
    /// Doktor kaydı olan kullanıcının bilgilerini günceller.
    /// </summary>
    public record CompleteRegistrationCommand : IRequest
    {
        public string Id { get; init; } = string.Empty;
        public string FirstName { get; init; } = string.Empty;
        public string LastName { get; init; } = string.Empty;
        public string PhoneNumber { get; init; } = string.Empty;
    }

    public class CompleteRegistrationCommandHandler : IRequestHandler<CompleteRegistrationCommand>
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly IApplicationDbContext _context;

        public CompleteRegistrationCommandHandler(UserManager<AppUser> userManager, IApplicationDbContext context)
        {
            _userManager = userManager;
            _context = context;
        }

        public async Task Handle(CompleteRegistrationCommand request, CancellationToken cancellationToken)
        {
            var user = await _userManager.FindByIdAsync(request.Id)
                ?? throw new NotFoundException("Kullanıcı", request.Id);

            var details = new Doctor(request.FirstName, request.LastName, request.PhoneNumber);
            var existing = await _context.Doctors
                .Where(d => d.AppUserId == user.Id || d.PhoneNumber == details.PhoneNumber)
                .ToListAsync(cancellationToken);
            if (existing.Any(d => d.AppUserId != null && d.AppUserId != user.Id))
                throw new InvalidActionException("Bu telefon numarası başka bir kullanıcının doktor kaydında var.");

            // Kullanıcıya bağlanmamış bir doktor kaydı varsa hastaları ve randevularıyla birlikte o bağlanır, ikincisi açılmaz
            var doctor = existing.Find(d => d.AppUserId == user.Id) ?? existing.FirstOrDefault();
            if (doctor == null) _context.Doctors.Add(doctor = details);
            else doctor.SetDetails(request.FirstName, request.LastName, request.PhoneNumber);

            doctor.AppUserId = user.Id;
            user.FullName = $"{doctor.FirstName} {doctor.LastName}";
            user.IsApproved = true;

            // UserManager aynı DbContext'i kullanır: doktor kaydı, rol ve onay birlikte kaydedilir ya da hiçbiri kaydedilmez.
            // Rolü olan (ör. doktor kaydı eksik admin) rolünü korur.
            var hasRole = (await _userManager.GetRolesAsync(user)).Count > 0;
            var result = hasRole
                ? await _userManager.UpdateAsync(user)
                : await _userManager.AddToRoleAsync(user, AppRoles.Doctor);
            result.EnsureSucceeded();
        }
    }
}
