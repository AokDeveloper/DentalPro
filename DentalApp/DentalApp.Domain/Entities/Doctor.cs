using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;

namespace DentalApp.Domain.Entities
{
    public class Doctor : BaseEntity
    {
        public string TCKN { get; private set; }
        public string FirstName { get; private set; }
        public string LastName { get; private set; }
        public string? AppUserId { get; set; }
        public AppUser? AppUser { get; set; }
        public ICollection<Appointment> Appointments { get; set; }
        public ICollection<Patient> Patients { get; private set; } = new List<Patient>();

        protected Doctor()
        {
        }
        public Doctor(string tckn, string firstName, string lastName) => SetDetails(tckn, firstName, lastName);

        public void SetDetails(string tckn, string firstName, string lastName)
        {
            tckn = tckn?.Trim() ?? string.Empty;
            firstName = firstName?.Trim() ?? string.Empty;
            lastName = lastName?.Trim() ?? string.Empty;
            if (tckn.Length != 11 || !tckn.All(char.IsAsciiDigit))
                throw new InvalidActionException("TC kimlik no 11 rakamdan oluşmalı.");
            if (firstName.Length == 0 || lastName.Length == 0)
                throw new InvalidActionException("Doktorun adını ve soyadını yazın.");

            TCKN = tckn;
            FirstName = firstName;
            LastName = lastName;
        }
    }

}
