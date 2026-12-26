namespace DentalApp.Application.Common.Interfaces
{
    /// <summary>Hasta listesinin Excel dosyası: boş şablonu hazırlar, doldurulmuş olanı okur.</summary>
    public interface IPatientSheetService
    {
        /// <param name="supervisorNames">Danışman hoca sütunundaki açılır listenin seçenekleri</param>
        byte[] CreateTemplate(IReadOnlyList<string> supervisorNames);

        /// <summary>Dolu satırları yazıldığı gibi döner, bilgilerin doğruluğuna bakmaz.</summary>
        List<PatientSheetRow> Read(Stream file);
    }

    /// <param name="RowNumber">Excel'deki satır numarası</param>
    /// <param name="BirthDate">Tarih hücrelerinde "gg.aa.yyyy", yazı hücrelerinde yazıldığı gibi</param>
    public record PatientSheetRow(int RowNumber, string FirstName, string LastName, string Tckn, string BirthDate, string PhoneNumber, string Supervisor);
}
