using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Patients
{
    /// <summary>Bir hasta sistemde tek kez ve tek doktorda kayıtlı olabilir.</summary>
    public static class UniqueTckn
    {
        /// <summary>Numara başka bir hastada varsa veritabanı hatası yerine nedenini söyleyen hatayı fırlatır.</summary>
        /// <param name="patientId">Düzenlenen hasta, yeni kayıtta boş</param>
        public static async Task EnsureFreeAsync(IApplicationDbContext context, string tckn, Guid doctorId, Guid? patientId, CancellationToken cancellationToken)
        {
            // Silinmiş kayıtlar da tekil indekse takıldığı için sorgu filtresi kapatılır
            var existing = await context.Patients
                .IgnoreQueryFilters()
                .Where(p => p.TCKN == tckn && p.Id != patientId)
                .Select(p => new { p.IsDeleted, p.DoctorId })
                .FirstOrDefaultAsync(cancellationToken);
            if (existing == null) return;

            throw new InvalidActionException(TakenReason(existing.IsDeleted, existing.DoctorId == doctorId));
        }

        /// <summary>Numaranın neden kullanılamadığı. Hastanın kimde kayıtlı olduğu söylenmez, yalnızca kendi listesinde aramasın diye başka doktorda olduğu belirtilir.</summary>
        public static string TakenReason(bool isDeleted, bool isOwnPatient) =>
            isDeleted ? "Bu T.C. Kimlik Numarası daha önce silinmiş bir hasta kaydına ait, yeniden kullanılamaz."
            : isOwnPatient ? "Bu T.C. Kimlik Numarası ile kayıtlı bir hastanız zaten var."
            : "Bu T.C. Kimlik Numarası başka bir doktorun hastasına ait. Bir hasta yalnızca tek doktorda kayıtlı olabilir.";
    }
}
