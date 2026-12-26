using System.Text.RegularExpressions;

namespace DentalApp.Domain.Common
{
    public static class PhoneNumbers
    {
        /// <summary>
        /// Numarayı kayıtlarda kullanılan "(5XX) XXX XX XX" biçimine çevirir, 10 haneli bir numara değilse null döner.
        /// Aynı numara başında 0 ya da +90 ile yazılsa da tek biçimde saklanır.
        /// </summary>
        public static string? Format(string? phoneNumber)
        {
            var digits = Regex.Match(Regex.Replace(phoneNumber ?? string.Empty, "[^0-9]", ""), "^(0*90)?0?(?<number>[1-9][0-9]{9})$").Groups["number"].Value;
            return digits.Length == 0 ? null : $"({digits[..3]}) {digits[3..6]} {digits[6..8]} {digits[8..]}";
        }
    }
}
