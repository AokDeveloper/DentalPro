using DentalApp.Application.Features.Auth.Commands.Register;
using FastEndpoints;
using MediatR;
using DentalApp.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.WebApi.Endpoints.Auth
{
    public class Register : Endpoint<RegisterCommand, object>
    {
        private readonly ISender _sender;
        private readonly UserManager<AppUser> _userManager;
        private readonly IConfiguration _configuration;

        public Register(ISender sender, UserManager<AppUser> userManager, IConfiguration configuration)
        {
            _sender = sender;
            _userManager = userManager;
            _configuration = configuration;
        }

        public override void Configure()
        {
            Post("/api/auth/register");
            AllowAnonymous(); // Kontrol HandleAsync icinde: bkz. Auth:AllowOpenRegistration
            Summary(s =>
            {
                s.Summary = "Yeni kullanıcı kaydı";
                s.Description = "Ad Soyad, Email ve Şifre (En az 6 karakter) ile kayıt olun.";
            });
        }

        public override async Task HandleAsync(RegisterCommand req, CancellationToken ct)
        {
            // Internete acik ortamda herkes hesap acamasin:
            // - Sisteme giris yapmis bir kullanici yeni kullanici ekleyebilir,
            // - Hic kullanici yoksa ilk (yonetici) hesap acilabilir,
            // - Auth:AllowOpenRegistration=true ise (gelistirme) herkes kayit olabilir.
            var isAuthenticated = User.Identity?.IsAuthenticated == true;
            var openRegistration = _configuration.GetValue<bool>("Auth:AllowOpenRegistration");
            if (!isAuthenticated && !openRegistration && await _userManager.Users.AnyAsync(ct))
            {
                await SendForbiddenAsync(ct);
                return;
            }

            // Application katmanındaki Command'i çağır
            var userId = await _sender.Send(req, ct);

            await SendOkAsync(new { message = "Kayıt başarılı", userId = userId }, ct);
        }
    }
}