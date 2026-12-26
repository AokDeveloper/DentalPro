using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Patients.Queries.PatientImportTemplate
{
    /// <summary>Hastaları toplu eklemek için doldurulacak boş Excel dosyası</summary>
    public record PatientImportTemplateQuery : IRequest<byte[]>;

    public class PatientImportTemplateQueryHandler : IRequestHandler<PatientImportTemplateQuery, byte[]>
    {
        private readonly IApplicationDbContext _context;
        private readonly IPatientSheetService _sheetService;

        public PatientImportTemplateQueryHandler(IApplicationDbContext context, IPatientSheetService sheetService)
        {
            _context = context;
            _sheetService = sheetService;
        }

        public async Task<byte[]> Handle(PatientImportTemplateQuery request, CancellationToken cancellationToken)
        {
            var supervisorNames = await _context.Supervisors
                .Where(s => !s.IsDeleted)
                .OrderBy(s => s.FullName)
                .Select(s => s.FullName)
                .ToListAsync(cancellationToken);
            return _sheetService.CreateTemplate(supervisorNames);
        }
    }
}
