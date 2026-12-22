using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;

namespace DentalApp.Domain.Entities
{
    /// <summary>
    /// Danisman hoca. Silme yerine pasife alinir (IsDeleted): yeni hastalarda secilemez, daha once atandigi hastalarda kalir.
    /// </summary>
    public class Supervisor : BaseEntity
    {
        public const int NameMaxLength = 100;

        /// <summary>Unvaniyla birlikte, or. "Prof. Dr. Ad Soyad"</summary>
        public string FullName { get; private set; } = null!;

        public ICollection<Patient> Patients { get; private set; } = new List<Patient>();

        protected Supervisor() { }

        public Supervisor(string fullName) => Rename(fullName);

        public void Rename(string fullName)
        {
            fullName = fullName?.Trim() ?? string.Empty;
            if (fullName.Length == 0)
                throw new InvalidActionException("Danışman hocanın adını yazın.");
            if (fullName.Length > NameMaxLength)
                throw new InvalidActionException($"Danışman hocanın adı en fazla {NameMaxLength} karakter olabilir.");
            FullName = fullName;
        }

        public void SetActive(bool isActive) => IsDeleted = !isActive;
    }
}
