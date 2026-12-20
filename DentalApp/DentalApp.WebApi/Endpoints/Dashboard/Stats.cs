using DentalApp.Application.Features.Dashboard.Queries;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Dashboard
{
    public class Stats : EndpointWithoutRequest<DashboardStatsResponse>
    {
        private readonly ISender _sender;

        public Stats(ISender sender)
        {
            _sender = sender;
        }

        public override void Configure()
        {
            Get("/api/dashboard/stats");
            Summary(s =>
            {
                s.Summary = "Dashboard istatistikleri";
                s.Description = "Giriş yapan asistanın hasta sayısı, toplam randevu, yapılan işlem (tamamlanan randevu) ve bugünkü randevu sayısı.";
            });
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await SendOkAsync(await _sender.Send(new GetDashboardStatsQuery(), ct), ct);
        }
    }
}
