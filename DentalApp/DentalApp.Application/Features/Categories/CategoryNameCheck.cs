using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace DentalApp.Application.Features.Categories
{
    public static class CategoryNameCheck
    {
        private static readonly CultureInfo Turkish = CultureInfo.GetCultureInfo("tr-TR");

        /// <summary>Ayni yerde (ana kategoriler arasinda ya da ayni kategorinin altinda) ayni ad iki kez kullanilamaz.</summary>
        public static async Task EnsureNameIsFreeAsync(this IApplicationDbContext context, PatientCategory category, CancellationToken cancellationToken)
        {
            var siblings = await context.PatientCategories
                .AsNoTracking()
                .Where(c => c.ParentId == category.ParentId && c.Id != category.Id)
                .Select(c => new { c.Name, c.IsDeleted })
                .ToListAsync(cancellationToken);

            // Buyuk kucuk harf farki Turkce kurallarla yok sayilir ("DİŞ" ile "Diş" ayni addir)
            var same = siblings
                .OrderBy(c => c.IsDeleted)
                .FirstOrDefault(c => string.Compare(c.Name.Trim(), category.Name, Turkish, CompareOptions.IgnoreCase) == 0);
            if (same == null) return;

            throw new InvalidActionException(same.IsDeleted
                ? $"\"{same.Name}\" pasif olarak zaten var. Yenisini eklemek yerine onu aktife alın."
                : $"\"{same.Name}\" zaten var.");
        }
    }
}
