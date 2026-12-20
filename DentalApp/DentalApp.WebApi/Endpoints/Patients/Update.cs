using DentalApp.Application.Features.Patients.Commands.UpdatePatient;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Patients
{
    public class Update : Endpoint<UpdatePatientCommand>
    {
        private readonly ISender _sender;

        public Update(ISender sender)
        {
            _sender = sender;
        }

        public override void Configure()
        {
            Put("/api/patients/{id}");
            Summary(s =>
            {
                s.Summary = "Hasta bilgilerini güncelle";
                s.Description = "Yanlış girilen hasta bilgilerini (ad, soyad, TCKN, telefon, doğum tarihi, danışman, not, etiketler) düzeltir. Sadece kendi hastanız.";
            });
        }

        public override async Task HandleAsync(UpdatePatientCommand req, CancellationToken ct)
        {
            await _sender.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }
}
