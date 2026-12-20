using DentalApp.Application.Features.Patients.Commands.DeleteImage;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Patients
{
    public class DeleteImageRequest
    {
        public Guid Id { get; set; }
    }

    public class DeleteImage : Endpoint<DeleteImageRequest>
    {
        private readonly ISender _sender;

        public DeleteImage(ISender sender)
        {
            _sender = sender;
        }

        public override void Configure()
        {
            Delete("/api/patients/images/{id}");
            Summary(s =>
            {
                s.Summary = "Hasta fotoğrafını sil";
                s.Description = "Fotoğraf kaydını ve dosyasını kalıcı olarak siler. Sadece kendi hastanızın fotoğrafları silinebilir.";
            });
        }

        public override async Task HandleAsync(DeleteImageRequest req, CancellationToken ct)
        {
            await _sender.Send(new DeleteTreatmentImageCommand(req.Id), ct);
            await SendNoContentAsync(ct);
        }
    }
}
