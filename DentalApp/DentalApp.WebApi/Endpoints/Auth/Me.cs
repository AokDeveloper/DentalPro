using DentalApp.Application.Features.Auth.Queries.Me;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Auth
{
    public class Me : EndpointWithoutRequest<MyProfileResponse>
    {
        private readonly ISender _sender;

        public Me(ISender sender)
        {
            _sender = sender;
        }

        public override void Configure()
        {
            Get("/api/auth/me");
            Summary(s =>
            {
                s.Summary = "Giriş yapan kullanıcının profil bilgileri";
                s.Description = "Ad soyad, e-posta, bağlı doktor kaydı ve hasta / randevu sayıları.";
            });
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await SendOkAsync(await _sender.Send(new GetMyProfileQuery(), ct), ct);
        }
    }
}
