using DentalApp.Application.Features.Patients.Commands.ImportPatients;
using DentalApp.Application.Features.Patients.Queries.PatientImportTemplate;
using DentalApp.Domain.DomainExceptionHandler;
using FastEndpoints;
using MediatR;
using System.Text.Json;

namespace DentalApp.WebApi.Endpoints.Patients
{
    public class ImportPatientsRequest
    {
        public IFormFile? File { get; set; }
        /// <summary>Kapalıysa dosya yalnızca kontrol edilir</summary>
        public bool Save { get; set; }
        /// <summary>JSON: { "dosyadaki hoca adı": "danışmanın id'si" ya da null }</summary>
        public string? SupervisorChoices { get; set; }
    }

    public class Import : Endpoint<ImportPatientsRequest, ImportPatientsResponse>
    {
        private const long MaxFileSizeBytes = 5 * 1024 * 1024;

        private readonly ISender _sender;

        public Import(ISender sender) => _sender = sender;

        public override void Configure()
        {
            Post("/api/patients/import");
            AllowFileUploads();
        }

        public override async Task HandleAsync(ImportPatientsRequest req, CancellationToken ct)
        {
            if (req.File is null)
                throw new InvalidActionException("Excel dosyasını seçin.");
            if (req.File.Length > MaxFileSizeBytes)
                throw new InvalidActionException("Dosya en fazla 5 MB olabilir.");

            using var stream = req.File.OpenReadStream();
            var result = await _sender.Send(new ImportPatientsCommand
            {
                File = stream,
                Save = req.Save,
                SupervisorChoices = ParseChoices(req.SupervisorChoices)
            }, ct);
            await SendOkAsync(result, ct);
        }

        private static Dictionary<string, Guid?> ParseChoices(string? json)
        {
            if (string.IsNullOrEmpty(json)) return new();
            try
            {
                return JsonSerializer.Deserialize<Dictionary<string, Guid?>>(json) ?? new();
            }
            catch (JsonException)
            {
                throw new InvalidActionException("Danışman seçimleri okunamadı.");
            }
        }
    }

    public class ImportTemplate : EndpointWithoutRequest
    {
        private readonly ISender _sender;

        public ImportTemplate(ISender sender) => _sender = sender;

        public override void Configure() => Get("/api/patients/import-template");

        public override async Task HandleAsync(CancellationToken ct)
        {
            var file = await _sender.Send(new PatientImportTemplateQuery(), ct);
            await SendBytesAsync(file, "hasta-sablonu.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", cancellation: ct);
        }
    }
}
