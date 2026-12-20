using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace DentalApp.Application.Features.Patients.Commands.DeleteImage
{
    public record DeleteTreatmentImageCommand(Guid Id) : IRequest;

    public class DeleteTreatmentImageCommandHandler : IRequestHandler<DeleteTreatmentImageCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly IFileStorageService _storageService;
        private readonly ICurrentUserService _currentUserService;
        private readonly ILogger<DeleteTreatmentImageCommandHandler> _logger;

        public DeleteTreatmentImageCommandHandler(
            IApplicationDbContext context,
            IFileStorageService storageService,
            ICurrentUserService currentUserService,
            ILogger<DeleteTreatmentImageCommandHandler> logger)
        {
            _context = context;
            _storageService = storageService;
            _currentUserService = currentUserService;
            _logger = logger;
        }

        public async Task Handle(DeleteTreatmentImageCommand request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: sadece giris yapan asistanin kendi hastasina ait fotograf silinebilir
            var currentDoctorId = _currentUserService.GetRequiredDoctorId();
            var image = await _context.TreatmentImages
                .FirstOrDefaultAsync(i => i.Id == request.Id
                    && _context.Patients.Any(p => p.Id == i.PatientId && p.DoctorId == currentDoctorId),
                    cancellationToken)
                ?? throw new NotFoundException("Fotoğraf", request.Id);

            // Once kayit silinir (AuditLog'a eski degerleriyle yazilir), sonra dosya diskten kaldirilir.
            // Dosya silinemezse kullaniciya hata gostermeyiz: kayit zaten yok, dosya erisilemez durumdadir.
            _context.TreatmentImages.Remove(image);
            await _context.SaveChangesAsync(cancellationToken);

            try
            {
                await _storageService.DeleteAsync(image.ImageUrl);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Fotoğraf kaydı silindi ama dosya silinemedi: {ImageId}", image.Id);
            }
        }
    }
}
