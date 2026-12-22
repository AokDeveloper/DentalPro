using DentalApp.Application.Features.Appointments.Commands.MarkAppointmentMessage;
using DentalApp.Application.Features.Appointments.Queries.GetAppointmentMessages;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Appointments
{
    public class GetMessages : EndpointWithoutRequest<AppointmentMessagesResponse>
    {
        private readonly IMediator _mediator;

        public GetMessages(IMediator mediator)
        {
            _mediator = mediator;
        }

        public override void Configure()
        {
            Get("/api/appointments/messages");
            Summary(s =>
            {
                s.Summary = "WhatsApp Mesaj Listeleri";
                s.Description = "İlk mesajı gönderilmemiş randevular ve yarınki randevular (iki ayrı liste).";
            });
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await SendOkAsync(await _mediator.Send(new GetAppointmentMessagesQuery(), ct), ct);
        }
    }

    public class MarkMessage : Endpoint<MarkAppointmentMessageCommand>
    {
        private readonly IMediator _mediator;

        public MarkMessage(IMediator mediator)
        {
            _mediator = mediator;
        }

        public override void Configure()
        {
            Put("/api/appointments/{id}/message");
            Summary(s =>
            {
                s.Summary = "WhatsApp Mesajını İşaretle";
                s.Description = "İlk mesaj (1) ya da hatırlatma (2) için WhatsApp'ın açıldığını işaretler; opened=false işareti geri alır.";
            });
        }

        public override async Task HandleAsync(MarkAppointmentMessageCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }
}
