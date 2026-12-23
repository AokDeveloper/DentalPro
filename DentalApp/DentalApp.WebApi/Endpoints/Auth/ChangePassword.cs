using DentalApp.Application.Features.Auth.Commands.ChangePassword;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Auth
{
    public class ChangePassword : Endpoint<ChangePasswordCommand>
    {
        private readonly ISender _sender;

        public ChangePassword(ISender sender)
        {
            _sender = sender;
        }

        public override void Configure()
        {
            Post("/api/auth/change-password");
            // Açık kalmış bir oturumda eski şifre denenerek bulunmasın: kayıttaki gibi bir adresten 10 dakikada en fazla 20 deneme
            Throttle(hitLimit: 20, durationSeconds: 600, headerName: "CF-Connecting-IP");
            Summary(s =>
            {
                s.Summary = "Giriş yapan kullanıcının şifresini değiştir";
                s.Description = "Eski şifre doğruysa yenisi (en az 6 karakter) kaydedilir. Açık oturumlar süreleri dolana kadar çalışmaya devam eder.";
            });
        }

        public override async Task HandleAsync(ChangePasswordCommand req, CancellationToken ct)
        {
            await _sender.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }
}
