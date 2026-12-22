using DentalApp.Application.Features.Supervisors.Commands;
using DentalApp.Application.Features.Supervisors.Queries;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Admin
{
    public class GetManagedSupervisors : EndpointWithoutRequest<GetManagedSupervisorsResponse>
    {
        private readonly IMediator _mediator;
        public GetManagedSupervisors(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Get("supervisors");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Danışman hocaları pasifler dahil listele");
        }

        public override async Task HandleAsync(CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(new GetManagedSupervisorsQuery(), ct), ct);
    }

    public class CreateSupervisor : Endpoint<CreateSupervisorCommand, Guid>
    {
        private readonly IMediator _mediator;
        public CreateSupervisor(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Post("supervisors");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Danışman hoca ekle");
        }

        public override async Task HandleAsync(CreateSupervisorCommand req, CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(req, ct), ct);
    }

    public class RenameSupervisor : Endpoint<RenameSupervisorCommand>
    {
        private readonly IMediator _mediator;
        public RenameSupervisor(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("supervisors/{id}");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Danışman hocanın adını değiştir");
        }

        public override async Task HandleAsync(RenameSupervisorCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }

    public class DeactivateSupervisor : EndpointWithoutRequest
    {
        private readonly IMediator _mediator;
        public DeactivateSupervisor(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Delete("supervisors/{id}");
            Group<AdminGroup>();
            Summary(s =>
            {
                s.Summary = "Danışman hocayı pasife al";
                s.Description = "Kayıt silinmez; atandığı hastalarda adı kalır.";
            });
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await _mediator.Send(new SetSupervisorActiveCommand(Route<Guid>("id"), false), ct);
            await SendNoContentAsync(ct);
        }
    }

    public class ActivateSupervisor : EndpointWithoutRequest
    {
        private readonly IMediator _mediator;
        public ActivateSupervisor(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("supervisors/{id}/activate");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Pasif danışman hocayı yeniden aktife al");
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await _mediator.Send(new SetSupervisorActiveCommand(Route<Guid>("id"), true), ct);
            await SendNoContentAsync(ct);
        }
    }
}
