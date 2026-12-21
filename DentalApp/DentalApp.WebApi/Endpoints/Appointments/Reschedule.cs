using DentalApp.Application.Features.Appointments.Commands.RescheduleAppointment;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Appointments
{
    public class Reschedule : Endpoint<RescheduleAppointmentCommand>
    {
        private readonly IMediator _mediator;

        public Reschedule(IMediator mediator)
        {
            _mediator = mediator;
        }

        public override void Configure()
        {
            Put("/api/appointments/{id}/reschedule");
            Summary(s =>
            {
                s.Summary = "Randevu Saatini Değiştir";
                s.Description = "Planlanan bir randevuyu boş bir saate taşır. Hasta, süre ve notlar değişmez.";
            });
        }

        public override async Task HandleAsync(RescheduleAppointmentCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }
}
