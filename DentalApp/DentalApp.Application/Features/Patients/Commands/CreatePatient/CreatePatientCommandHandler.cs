using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore; // ToListAsync ve Where için gerekli

namespace DentalApp.Application.Features.Patients.Commands.CreatePatient
{
    public class CreatePatientCommandHandler : IRequestHandler<CreatePatientCommand, Guid>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public CreatePatientCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<Guid> Handle(CreatePatientCommand request, CancellationToken cancellationToken)
        {
            var currentDoctorId = _currentUserService.DoctorId;

            if (currentDoctorId == null)
            {
                throw new UnauthorizedAccessException("Geçerli bir doktor oturumu bulunamadı. Lütfen tekrar giriş yapın.");
            }

            // TCKN tekil: ayni numarayla kayitli hasta varsa veritabani hatasi (500) yerine anlasilir mesaj donulur.
            // Silinmis kayitlar da tekil indekse takildigi icin sorgu filtresi kapatilir.
            var existing = await _context.Patients
                .IgnoreQueryFilters()
                .Where(p => p.TCKN == request.TCKN)
                .Select(p => new { p.IsDeleted })
                .FirstOrDefaultAsync(cancellationToken);
            if (existing != null)
            {
                throw new InvalidActionException(existing.IsDeleted
                    ? "Bu T.C. Kimlik Numarası daha önce silinmiş bir hasta kaydına ait. Aynı numarayla yeni kayıt açılamaz."
                    : "Bu T.C. Kimlik Numarası ile kayıtlı bir hasta zaten var.");
            }

            // 1. Hastayı mevcut constructor ile oluşturuyoruz
            var entity = new Patient(
                request.FirstName,
                request.LastName,
                request.TCKN,
                request.PhoneNumber,
                request.BirthDate,               
                currentDoctorId.Value,
                request.SupervisorId,
                 request.PatientNotes
            );

            // 2. EĞER KATEGORİ SEÇİLMİŞSE, ÇOKA ÇOK İLİŞKİYİ KUR
            if (request.SelectedCategoryIds != null && request.SelectedCategoryIds.Any())
            {
                // Gelen ID'lerin veritabanında gerçekten olup olmadığını kontrol ederek getiriyoruz.
                // Bu adım, sahte veya silinmiş bir ID gönderilmesini (Veri Bütünlüğü hatasını) önler.
                var validCategories = await _context.PatientCategories
                    .Where(c => request.SelectedCategoryIds.Contains(c.Id))
                    .ToListAsync(cancellationToken);

                // EF Core bu atamayı gördüğünde, ara tabloya (PatientCategoryAssignments) 
                // otomatik olarak kayıtları INSERT edecektir.
                foreach (var category in validCategories)
                {
                    entity.PatientCategories.Add(category);
                }
            }

            // 3. Hastayı (ve eklenmişse kategorilerini) veritabanına kaydet
            _context.Patients.Add(entity);

            await _context.SaveChangesAsync(cancellationToken);

            return entity.Id;
        }
    }
}