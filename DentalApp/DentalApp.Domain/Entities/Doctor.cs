using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;
using System.Text.RegularExpressions;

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

            PhoneNumber = FormatPhone(phoneNumber);
            FirstName = firstName;
            LastName = lastName;
        }

        // Aynı numara başında 0 ya da +90 ile yazılsa da hastalarınkiyle aynı, tek biçimde saklanır
        private static string FormatPhone(string? phoneNumber)
        {
            var digits = Regex.Match(Regex.Replace(phoneNumber ?? string.Empty, "[^0-9]", ""), "^(0*90)?0?(?<number>[1-9][0-9]{9})$").Groups["number"].Value;
            if (digits.Length == 0)
                throw new InvalidActionException("Telefon numarası 10 haneli olmalı.");

            return $"({digits[..3]}) {digits[3..6]} {digits[6..8]} {digits[8..]}";
        }
    }

}
