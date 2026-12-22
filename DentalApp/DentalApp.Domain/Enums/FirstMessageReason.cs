namespace DentalApp.Domain.Enums
{
    // Hastaya gonderilecek ilk WhatsApp mesajinin nedeni; mesaj metni buna gore secilir
    public enum FirstMessageReason
    {
        Yok = 0,         // Istenmiyor: mesaj takibinden once acilmis randevular
        YeniRandevu = 1, // Randevu olusturuldu
        SaatDegisti = 2  // Randevu baska bir gune veya saate tasindi
    }
}
