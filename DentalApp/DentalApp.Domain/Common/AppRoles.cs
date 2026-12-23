namespace DentalApp.Domain.Common
{
    /// <summary>AspNetRoles tablosundaki rol adları. Hasta ve randevularda rol fark etmez: herkes yalnızca kendi kayıtlarını görür.</summary>
    public static class AppRoles
    {
        /// <summary>Doktorun yaptığı her şeyi yapar, ayrıca Yönetici Paneli'ni kullanır</summary>
        public const string Admin = "admin";

        /// <summary>Kaydı Yönetici Paneli'nde tamamlanan herkes</summary>
        public const string Doctor = "doctor";
    }
}
