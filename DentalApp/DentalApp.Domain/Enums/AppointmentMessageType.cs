namespace DentalApp.Domain.Enums
{
    // Randevu icin hastaya elle gonderilen WhatsApp mesajlari; ikisi ayri izlenir
    public enum AppointmentMessageType
    {
        IlkMesaj = 1,  // Randevu olusturulunca veya saati degisince
        Hatirlatma = 2 // Randevudan bir gun once
    }
}
