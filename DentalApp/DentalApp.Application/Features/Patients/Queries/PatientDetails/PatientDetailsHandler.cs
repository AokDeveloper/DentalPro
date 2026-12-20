using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Features.Patients.Queries.PatientDetails
{
    public class PatientDetailsHandler : IRequestHandler<PatientDetailsQuery, PatientDetailsResponse>
    {
        private readonly IApplicationDbContext _context;
        private readonly IFileStorageService _storageService;
        private readonly ICurrentUserService _currentUserService;
        public PatientDetailsHandler(IApplicationDbContext context, IFileStorageService storageService, ICurrentUserService currentUserService)
        {
            _context = context;
            _storageService = storageService;
            _currentUserService = currentUserService;
        }
        public async Task<PatientDetailsResponse> Handle(PatientDetailsQuery request, CancellationToken cancellationToken)
        {
           var currentDoctorId = _currentUserService.GetRequiredDoctorId();

           // Veri izolasyonu: sadece giris yapan asistana ait hasta getirilir
           var patientDetail = await _context.Patients
                .AsNoTracking()
                .Where(p=> p.Id== request.PatientId && p.DoctorId == currentDoctorId)
                .Select(p=> new PatientDetailDto(
                    p.Id,
                    p.FirstName,
                    p.LastName,
                    p.TCKN,
                    p.PhoneNumber,
                    p.BirthDate,
                    p.PatientNotes,
                    p.Supervisor != null ? $"{p.Supervisor.FullName} " : "Atanmadı",
                    p.SupervisorId,

                    p.TreatmentImages
                        .Where(img => img.Type == TreatmentImageType.Profile)
                        .OrderByDescending(img => img.CreatedOn)
                        .Select(img => img.ImageUrl)
                        .FirstOrDefault(),

                    p.TreatmentImages
                        .Where(img => img.Type == TreatmentImageType.Profile)
                        .OrderByDescending(img => img.CreatedOn)
                        .Select(img => (Guid?)img.Id)
                        .FirstOrDefault(),

                    p.PatientCategories
                        .Select(c => new PatientDetailCategoryDto(c.Id, c.Name))
                        .ToList()
                    )).FirstOrDefaultAsync(cancellationToken);
            if (patientDetail == null)
            {
                // Projendeki hata yönetimine göre burayı değiştirebilirsin (örn: throw new NotFoundException(...))
                throw new NotFoundException("Hasta", request.PatientId);
            }

            if (patientDetail.ProfilePhotoUrl is not null)
                patientDetail = patientDetail with { ProfilePhotoUrl = _storageService.GetDisplayUrl(patientDetail.ProfilePhotoUrl) };

            return new PatientDetailsResponse
            {
                Patient = patientDetail
            };
        }
    }
}
