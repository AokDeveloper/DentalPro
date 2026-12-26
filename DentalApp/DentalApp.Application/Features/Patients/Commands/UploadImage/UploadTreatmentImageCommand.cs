using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Files;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using DentalApp.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Features.Patients.Commands.UploadImage
{
    // 1. İSTEK MODELİ
    public class UploadTreatmentImageCommand : IRequest<Guid>
    {
        public Guid PatientId { get; set; }
        public Stream FileStream { get; set; } // Dosyanın kendisi
        public string FileName { get; set; }
        public string ContentType { get; set; } // image/jpeg vb.
        public TreatmentImageType ImageType { get; set; }
        public DateOnly RecordDate { get; set; }
        public string? Notes { get; set; }
    }

    // 2. İŞLEYİCİ
    public class UploadTreatmentImageCommandHandler : IRequestHandler<UploadTreatmentImageCommand, Guid>
    {
        private readonly IApplicationDbContext _context;
        private readonly IFileStorageService _storageService; // MinIO Servisi
        private readonly ICurrentUserService _currentUserService;

        public UploadTreatmentImageCommandHandler(IApplicationDbContext context, IFileStorageService storageService, ICurrentUserService currentUserService)
        {
            _context = context;
            _storageService = storageService;
            _currentUserService = currentUserService;
        }
        public async Task<Guid> Handle(UploadTreatmentImageCommand request, CancellationToken cancellationToken)
        {
            // 1. Önce böyle bir hasta var mı diye kontrol edelim (Veriyi çekmeye gerek yok, var mı yok mu baksak yeter)
            // AsNoTracking performansı artırır.
            // Veri izolasyonu: sadece giris yapan asistanin kendi hastasina fotograf yuklenebilir
            var currentDoctorId = _currentUserService.GetRequiredDoctorId();
            var patientExists = await _context.Patients
                .AsNoTracking()
                .AnyAsync(p => p.Id == request.PatientId && p.DoctorId == currentDoctorId, cancellationToken);

            if (!patientExists)
                throw new NotFoundException("Hasta", request.PatientId);

            // Eski genel kategoriler yalnizca onceden yuklenmis fotograflarda durur
            if (!Enum.IsDefined(request.ImageType) || request.ImageType is TreatmentImageType.LegacyIntraoral or TreatmentImageType.LegacyExtraoral)
                throw new InvalidActionException("Bu fotoğraf kategorisi artık kullanılmıyor. Sayfayı yenileyip yeni kategorilerden birini seçin.");

            // Her hastanin en fazla bir profil fotografi olabilir; yanlissa once silinip yenisi yuklenir.
            if (request.ImageType == TreatmentImageType.Profile)
            {
                var hasProfilePhoto = await _context.TreatmentImages
                    .AnyAsync(i => i.PatientId == request.PatientId && i.Type == TreatmentImageType.Profile, cancellationToken);
                if (hasProfilePhoto)
                    throw new InvalidActionException("Bu hastanın zaten bir profil fotoğrafı var. Yenisini yüklemek için önce mevcut fotoğrafı silin.");
            }

            // 2. Dosyanin gercekten resim oldugunu icerigine bakarak dogrula (XSS'e karsi).
            // Uzanti ve Content-Type istemcinin soylediginden degil, tespit edilen turden alinir.
            var image = await ImageFileValidator.DetectAsync(request.FileStream, cancellationToken)
                ?? throw new ValidationException(new[] { new FluentValidation.Results.ValidationFailure("File", "Sadece JPEG, PNG veya WebP resim yüklenebilir (en fazla 20 MB).") });

            var safeFileName = $"patients/{request.PatientId}/{Guid.NewGuid()}{image.Extension}";

            // 3. Depolamaya yukle
            var imageUrl = await _storageService.UploadAsync(image.Stream, safeFileName, image.ContentType);

            // 4. --- DEĞİŞEN KISIM BURASI ---
            // Resmi doğrudan Entity olarak oluşturuyoruz.
            var newImage = new TreatmentImage(request.PatientId, imageUrl, request.ImageType, request.RecordDate, request.Notes);

            // Hasta üzerinden değil, doğrudan Resim tablosuna ekliyoruz.
            // Bu sayede EF Core "Hasta güncellendi mi?" karmaşasına girmez, sadece Insert yapar.
            _context.TreatmentImages.Add(newImage);

            // 5. Kaydet
            await _context.SaveChangesAsync(cancellationToken);

            return request.PatientId;
        }
    }
}