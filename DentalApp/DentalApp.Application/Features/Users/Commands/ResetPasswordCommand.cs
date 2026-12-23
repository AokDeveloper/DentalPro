using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Identity;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.AspNetCore.Identity;

namespace DentalApp.Application.Features.Users.Commands
{
    /// <summary>Admin, şifresini unutan kullanıcıya yeni şifre verir. Kullanıcı giriş yapınca isterse kendisi değiştirir (ChangePasswordCommand).</summary>
    public record ResetPasswordCommand : IRequest
    {
        public string Id { get; init; } = string.Empty;
        public string NewPassword { get; init; } = string.Empty;
    }

    public class ResetPasswordCommandHandler : IRequestHandler<ResetPasswordCommand>
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ICurrentUserService _currentUserService;

        public ResetPasswordCommandHandler(UserManager<AppUser> userManager, ICurrentUserService currentUserService)
        {
            _userManager = userManager;
            _currentUserService = currentUserService;
        }

        public async Task Handle(ResetPasswordCommand request, CancellationToken cancellationToken)
        {
            var user = await _userManager.FindByIdAsync(request.Id)
                ?? throw new NotFoundException("Kullanıcı", request.Id);

            // Burada eski şifre sorulmaz; admin'in açık kalmış oturumundan kendi hesabı ele geçirilemesin
            if (user.Id == _currentUserService.UserId)
                throw new InvalidActionException("Kendi şifrenizi profil menüsündeki “Şifre değiştir” ile değiştirebilirsiniz.");

            // Yeni şifre kurallara uymuyorsa eskisi geçerli kalır
            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var result = await _userManager.ResetPasswordAsync(user, token, request.NewPassword ?? string.Empty);
            result.EnsureSucceeded();
        }
    }
}
