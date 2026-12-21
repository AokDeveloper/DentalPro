using DentalApp.Application.Features.Planner;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Planner
{
    // GET /api/planner/events?from=2026-12-01T00:00:00&to=2027-01-12T00:00:00
    public class GetEvents : Endpoint<GetPlannerEventsQuery, GetPlannerEventsResponse>
    {
        private readonly IMediator _mediator;
        public GetEvents(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Get("/api/planner/events");
            Summary(s =>
            {
                s.Summary = "Planlayıcı kayıtlarını listele";
                s.Description = "Verilen tarih aralığındaki not, toplantı, görev ve hatırlatmaları getirir.";
            });
        }

        public override async Task HandleAsync(GetPlannerEventsQuery req, CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(req, ct), ct);
    }

    public class GetOpenTasks : EndpointWithoutRequest<GetPlannerEventsResponse>
    {
        private readonly IMediator _mediator;
        public GetOpenTasks(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Get("/api/planner/tasks/open");
            Summary(s => s.Summary = "Tamamlanmamış görevler (iş takibi listesi)");
        }

        public override async Task HandleAsync(CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(new GetOpenTasksQuery(), ct), ct);
    }

    public class CreateEvent : Endpoint<CreatePlannerEventCommand, Guid>
    {
        private readonly IMediator _mediator;
        public CreateEvent(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Post("/api/planner/events");
            Summary(s => s.Summary = "Planlayıcıya kayıt ekle");
        }

        public override async Task HandleAsync(CreatePlannerEventCommand req, CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(req, ct), ct);
    }

    public class UpdateEvent : Endpoint<UpdatePlannerEventCommand>
    {
        private readonly IMediator _mediator;
        public UpdateEvent(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("/api/planner/events/{id}");
            Summary(s => s.Summary = "Planlayıcı kaydını güncelle");
        }

        public override async Task HandleAsync(UpdatePlannerEventCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }

    public class DeleteEvent : Endpoint<DeletePlannerEventCommand>
    {
        private readonly IMediator _mediator;
        public DeleteEvent(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Delete("/api/planner/events/{id}");
            Summary(s => s.Summary = "Planlayıcı kaydını sil");
        }

        public override async Task HandleAsync(DeletePlannerEventCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }
}
