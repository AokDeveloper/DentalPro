using DentalApp.Application.Common.Identity;
using DentalApp.Application.Common.Time;
using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Features.Auth.Commands.Register
{
    /// <summary>Herkes kayıt olabilir. Yönetici kaydı tamamlayana kadar (CompleteRegistrationCommand) hesapla giriş yapılamaz.</summary>
    public record RegisterCommand(string FullName, string Email, string Password) : IRequest<RegisterResponse>;

    /// <param name="Message">Kullanıcıya gösterilecek, bundan sonra ne olacağını söyleyen metin</param>
    public record RegisterResponse(string UserId, string Message);

    public class RegisterCommandHandler : IRequestHandler<RegisterCommand, RegisterResponse>
    {
        private readonly UserManager<AppUser> _userManager;

        public RegisterCommandHandler(UserManager<AppUser> userManager)
        {
            _userManager = userManager;
        }

        public async Task<RegisterResponse> Handle(RegisterCommand request, CancellationToken cancellationToken)
        {
            var fullName = request.FullName?.Trim() ?? string.Empty;
            if (fullName.Length == 0) throw new InvalidActionException("Adınızı ve soyadınızı yazın.");
            if (fullName.Length > 100) throw new InvalidActionException("Ad soyad en fazla 100 karakter olabilir.");

            // Onaylayacak kimse olmadığı için sistemdeki ilk hesap onaylı ve admin olarak açılır, sonrakiler onaylanınca doktor olur
            var isFirstUser = !await _userManager.Users.AnyAsync(cancellationToken);

            var email = request.Email?.Trim() ?? string.Empty;
            var user = new AppUser
            {
                UserName = email, // Username email ile aynı olsun
                Email = email,
                FullName = fullName,
                IsApproved = isFirstUser,
                RegisteredOn = TurkeyTime.Now
            };

            // E-posta daha önce kayıtlı mı ve şifre kurallara uyuyor mu burada denetlenir
            var result = await _userManager.CreateAsync(user, request.Password ?? string.Empty);
            result.EnsureSucceeded();
            if (isFirstUser) (await _userManager.AddToRoleAsync(user, AppRoles.Admin)).EnsureSucceeded();

            return new RegisterResponse(user.Id, isFirstUser
                ? "Hesabınız hazır, giriş yapabilirsiniz."
                : "Sistem yöneticisi onay verdikten sonra oturum açabilirsiniz.");
        }
    }
}