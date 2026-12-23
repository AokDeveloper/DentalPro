using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Common;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Users.Queries
{
    /// <summary>Yönetici Paneli için bütün kullanıcılar.</summary>
    public record GetManagedUsersQuery : IRequest<GetManagedUsersResponse>;

    /// <param name="Doctor">Doktor kaydı olmayan kullanıcı giriş yapsa da hasta ve randevu göremez</param>
    public record ManagedUserDto(string Id, string FullName, string Email, DateTime? RegisteredOn, DoctorDetailsDto? Doctor, bool IsAdmin);

    public record DoctorDetailsDto(string FirstName, string LastName, string? PhoneNumber);

    /// <param name="Pending">Onay bekleyenler, en yeni kayıt üstte</param>
    /// <param name="Active">Giriş yapabilenler, ada göre</param>
    public record GetManagedUsersResponse(List<ManagedUserDto> Pending, List<ManagedUserDto> Active);

    public class GetManagedUsersQueryHandler : IRequestHandler<GetManagedUsersQuery, GetManagedUsersResponse>
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly IApplicationDbContext _context;

        public GetManagedUsersQueryHandler(UserManager<AppUser> userManager, IApplicationDbContext context)
        {
            _userManager = userManager;
            _context = context;
        }

        public async Task<GetManagedUsersResponse> Handle(GetManagedUsersQuery request, CancellationToken cancellationToken)
        {
            var adminIds = (await _userManager.GetUsersInRoleAsync(AppRoles.Admin)).Select(u => u.Id).ToList();
            var users = _userManager.Users.AsNoTracking();
            return new GetManagedUsersResponse(
                await ListAsync(users.Where(u => !u.IsApproved).OrderByDescending(u => u.RegisteredOn), adminIds, cancellationToken),
                await ListAsync(users.Where(u => u.IsApproved).OrderBy(u => u.FullName), adminIds, cancellationToken));
        }

        private Task<List<ManagedUserDto>> ListAsync(IQueryable<AppUser> users, List<string> adminIds, CancellationToken cancellationToken) => users
            .Select(u => new ManagedUserDto(u.Id, u.FullName, u.Email ?? string.Empty, u.RegisteredOn,
                _context.Doctors.Where(d => d.AppUserId == u.Id).Select(d => new DoctorDetailsDto(d.FirstName, d.LastName, d.PhoneNumber)).FirstOrDefault(),
                adminIds.Contains(u.Id)))
            .ToListAsync(cancellationToken);
    }
}
