using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Common.Interfaces
{
    public interface IFileStorageService
    {
        // Dosyayı yükler ve erişim yolunu (URL) döner
        Task<string> UploadAsync(Stream fileStream, string fileName, string contentType);

        // Veritabaninda saklanan adresi tarayicinin acabilecegi adrese cevirir.
        // Yayin ortaminda (Minio:PublicUrl dolu ise) kisa sureli imzali bir adres doner,
        // boylece hasta fotograflari herkese acik olmaz.
        string GetDisplayUrl(string? storedUrl);

        // Veritabaninda saklanan adrese ait dosyayi siler. Dosya zaten yoksa hata vermez.
        Task DeleteAsync(string storedUrl);
    }
}