using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;

namespace DentalApp.Domain.Entities
{
    public class Doctor : BaseEntity
    {
        public string FirstName { get; private set; }
        public string LastName { get; private set; }

        /// <summary>"(5XX) XXX XX XX" biçiminde. Bu alan eklenmeden önce açılmış kayıtlarda girilene kadar boştur.</summary>
        public string? PhoneNumber { get; private set; }

        public string? AppUserId { get; set; }
        public AppUser? AppUser { get; set; }
        public ICollection<Appointment> Appointments { get; set; }
        public ICollection<Patient> Patients { get; private set; } = new List<Patient>();

        protected Doctor()
        {
        }
        public Doctor(string firstName, string lastName, string phoneNumber) => SetDetails(firstName, lastName, phoneNumber);

        public void SetDetails(string firstName, string lastName, string phoneNumber)
        {
            firstName = firstName?.Trim() ?? string.Empty;
            lastName = lastName?.Trim() ?? string.Empty;
            if (firstName.Length == 0 || lastName.Length == 0)
                throw new InvalidActionException("Doktorun adını ve soyadını yazın.");

            PhoneNumber = PhoneNumbers.Format(phoneNumber)
                ?? throw new InvalidActionException("Telefon numarası 10 haneli olmalı.");
            FirstName = firstName;
            LastName = lastName;
        }
    }

}
