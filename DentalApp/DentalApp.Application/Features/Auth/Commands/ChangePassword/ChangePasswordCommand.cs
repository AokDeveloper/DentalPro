using DentalApp.Application.Common.Identity;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.AspNetCore.Identity;

namespace DentalApp.Application.Features.Auth.Commands.ChangePassword
{
    /// <summary>Oturum açmış kullanıcının kendi şifresini değiştirir. Kimin şifresi olduğu istekten değil oturumdan okunur.</summary>
    public record ChangePasswordCommand(string CurrentPassword, string NewPassword) : IRequest;

    public class ChangePasswordCommandHandler : IRequestHandler<ChangePasswordCommand>
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ICurrentUserService _currentUserService;

        public ChangePasswordCommandHandler(UserManager<AppUser> userManager, ICurrentUserService currentUserService)
        {
            _userManager = userManager;
            _currentUserService = currentUserService;
        }

        public async Task Handle(ChangePasswordCommand request, CancellationToken cancellationToken)
        {
            var userId = _currentUserService.UserId
                ?? throw new UnauthorizedAccessException("Oturum bulunamadı.");
            var user = await _userManager.FindByIdAsync(userId)
                ?? throw new UnauthorizedAccessException("Kullanıcı bulunamadı.");

            // Eski şifre doğru mu ve yeni şifre kurallara uyuyor mu burada denetlenir
            var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword ?? string.Empty, request.NewPassword ?? string.Empty);
            result.EnsureSucceeded();
        }
    }
}
