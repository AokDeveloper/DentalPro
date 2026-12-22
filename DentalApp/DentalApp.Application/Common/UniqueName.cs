using DentalApp.Domain.DomainExceptionHandler;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace DentalApp.Application.Common
{
    /// <summary>Yonetici Paneli'ndeki listelerde ayni adin iki kez kullanilmasini engeller.</summary>
    public static class UniqueName
    {
        public record Entry(string Name, bool IsDeleted);

        private static readonly CultureInfo Turkish = CultureInfo.GetCultureInfo("tr-TR");

        /// <param name="others">Ayni listedeki diger kayitlar, pasifler dahil</param>
        public static async Task EnsureFreeAsync(string name, IQueryable<Entry> others, CancellationToken cancellationToken)
        {
            // Buyuk kucuk harf farki Turkce kurallarla yok sayilir ("DİŞ" ile "Diş" ayni addir)
            var same = (await others.ToListAsync(cancellationToken))
                .OrderBy(o => o.IsDeleted)
                .FirstOrDefault(o => string.Compare(o.Name.Trim(), name, Turkish, CompareOptions.IgnoreCase) == 0);
            if (same == null) return;

            throw new InvalidActionException(same.IsDeleted
                ? $"\"{same.Name}\" pasif olarak zaten var. Yenisini eklemek yerine onu aktife alın."
                : $"\"{same.Name}\" zaten var.");
        }
    }
}
