namespace DentalApp.Application.Common.Interfaces
{
    public static class CurrentUserServiceExtensions
    {
        /// <summary>
        /// Giris yapan kullanicinin doktor kimligini doner; token'da yoksa islemi durdurur.
        /// Hasta ve randevu islemlerinde veri izolasyonu (her asistan sadece kendi kayitlari) icin kullanilir.
        /// </summary>
        public static Guid GetRequiredDoctorId(this ICurrentUserService currentUserService)
        {
            return currentUserService.DoctorId
                ?? throw new UnauthorizedAccessException("Geçerli bir doktor oturumu bulunamadı. Lütfen tekrar giriş yapın.");
        }
    }
}
