using DentalApp.Application.Features.Auth.Commands.Register;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Auth
{
    public class Register : Endpoint<RegisterCommand, RegisterResponse>
    {
        private readonly ISender _sender;

        public Register(ISender sender)
        {
            _sender = sender;
        }

        public override void Configure()
        {
            Post("/api/auth/register");
            AllowAnonymous(); // Herkes kayıt olabilir, giriş için Yönetici Paneli'nden onay gerekir
            // Herkese açık olduğu için bir adresten 10 dakikada en fazla 20 deneme. Cloudflare arkasında istemcinin adresi bu başlıktadır.
            Throttle(hitLimit: 20, durationSeconds: 600, headerName: "CF-Connecting-IP");
            Summary(s =>
            {
                s.Summary = "Yeni kullanıcı kaydı";
                s.Description = "Ad Soyad, Email ve Şifre (En az 6 karakter) ile kayıt olun. Yönetici onaylayana kadar giriş yapılamaz.";
            });
        }

        public override async Task HandleAsync(RegisterCommand req, CancellationToken ct)
        {
            // Application katmanındaki Command'i çağır
            await SendOkAsync(await _sender.Send(req, ct), ct);
        }
    }
}