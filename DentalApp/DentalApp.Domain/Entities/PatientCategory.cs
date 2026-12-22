using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;

namespace DentalApp.Domain.Entities
{
    /// <summary>
    /// Hasta etiketleri iki seviyelidir: kategori ve altindaki alt kategoriler. Hastaya alt kategoriler etiketlenir.
    /// Silme yerine pasife alinir (IsDeleted): yeni secimlerde cikmaz, daha once etiketlenen hastalarda kalir.
    /// </summary>
    public class PatientCategory : BaseEntity
    {
        public const int NameMaxLength = 100;

        public string Name { get; private set; } = null!;

        public Guid? ParentId { get; private set; }
        public PatientCategory? Parent { get; private set; }
        public ICollection<PatientCategory> SubCategories { get; private set; } = new List<PatientCategory>();

        public ICollection<Patient> Patients { get; private set; } = new List<Patient>();

        protected PatientCategory() { }

        public PatientCategory(string name, PatientCategory? parent)
        {
            if (parent?.ParentId != null)
                throw new InvalidActionException("Alt kategorinin altına yeni bir kategori eklenemez.");
            if (parent?.IsDeleted == true)
                throw new InvalidActionException("Pasif bir kategoriye alt kategori eklenemez. Önce kategoriyi aktife alın.");

            ParentId = parent?.Id;
            Rename(name);
        }

        public void Rename(string name)
        {
            name = name?.Trim() ?? string.Empty;
            if (name.Length == 0)
                throw new InvalidActionException("Kategori adını yazın.");
            if (name.Length > NameMaxLength)
                throw new InvalidActionException($"Kategori adı en fazla {NameMaxLength} karakter olabilir.");
            Name = name;
        }

        public void SetActive(bool isActive) => IsDeleted = !isActive;
    }
}
