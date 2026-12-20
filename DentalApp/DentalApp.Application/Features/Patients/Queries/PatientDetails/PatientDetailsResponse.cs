using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Features.Patients.Queries.PatientDetails
{
    public record PatientDetailCategoryDto(Guid Id, string Name);

    // Hastanın tüm detay bilgilerini ve profil fotoğrafını tutan ana DTO
    public record PatientDetailDto(
        Guid Id,
        string FirstName,
        string LastName,
        string TCKN,
        string PhoneNumber,
        DateOnly BirthDate,
        string? PatientNotes,
        string SupervisorFullName,
        Guid? SupervisorId,      // Düzenleme formunda seçili gelmesi için
        string? ProfilePhotoUrl, // Sadece Profil Fotoğrafının adresi
        Guid? ProfilePhotoId,    // Profil fotoğrafını silmek için
        List<PatientDetailCategoryDto> Categories
        
    );
    public record PatientDetailsResponse
    {
        public PatientDetailDto Patient { get; init; }
    }
}
