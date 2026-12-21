namespace DentalApp.Application.Common.Time
{
    /// <summary>
    /// Randevu saatleri Türkiye yerel saatiyle (saat dilimi bilgisi olmadan) kaydedilir.
    /// "Şu an" ve "bugün" hesapları da sunucunun saat diliminden bağımsız olarak Türkiye saatine göre yapılır.
    /// </summary>
    public static class TurkeyTime
    {
        private static readonly TimeZoneInfo Istanbul = FindIstanbulTimeZone();

        public static DateTime Now => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Istanbul);

        public static DateTime Today => Now.Date;

        private static TimeZoneInfo FindIstanbulTimeZone()
        {
            // Linux/Docker ve Windows (.NET 6+ ICU) IANA adini tanir; bulunamazsa sabit UTC+3 kullanilir
            try { return TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul"); }
            catch (TimeZoneNotFoundException) { return TimeZoneInfo.CreateCustomTimeZone("TR", TimeSpan.FromHours(3), "Türkiye", "Türkiye"); }
        }
    }
}
