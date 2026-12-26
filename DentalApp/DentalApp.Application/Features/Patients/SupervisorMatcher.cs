using System.Globalization;
using System.Text;

namespace DentalApp.Application.Features.Patients
{
    /// <summary>
    /// Excel'e yazılan hoca adını kayıtlı danışmanla eşleştirir. Unvan, büyük küçük harf ve Türkçe harf farkı gözetilmez;
    /// "Ayşe Hoca" gibi eksik yazılan ad da tek bir danışmana uyuyorsa eşleşir.
    /// </summary>
    public class SupervisorMatcher
    {
        private static readonly CultureInfo Turkish = CultureInfo.GetCultureInfo("tr-TR");

        private static readonly HashSet<string> Titles = new()
        {
            "prof", "profesor", "doc", "docent", "dr", "doktor", "dt", "uzm", "uzman", "ogr", "ogretim", "gor", "gorevlisi",
            "uye", "uyesi", "yrd", "yard", "yardimci", "ars", "arastirma", "hoca", "hocam", "sayin"
        };

        private readonly List<(Guid Id, string FullName, List<string> Words)> _supervisors;

        public SupervisorMatcher(IEnumerable<(Guid Id, string FullName)> supervisors) =>
            _supervisors = supervisors.Select(s => (s.Id, s.FullName, Words(s.FullName))).ToList();

        /// <summary>Eşleşen danışman; hiçbiri ya da birden çoğu uyuyorsa null</summary>
        public Guid? Match(string name)
        {
            var words = Words(name);
            if (words.Count == 0) return null;

            return Single(s => s.FullName == name)
                ?? Single(s => s.Words.SequenceEqual(words))
                ?? Single(s => words.All(s.Words.Contains));
        }

        private Guid? Single(Func<(Guid Id, string FullName, List<string> Words), bool> matches)
        {
            var found = _supervisors.Where(matches).Take(2).ToList();
            return found.Count == 1 ? found[0].Id : null;
        }

        private static List<string> Words(string name)
        {
            // Harflerin üstündeki ve altındaki işaretler ayrılıp atılır: "Çağrı" -> "cagri"
            var letters = name.ToLower(Turkish).Replace('ı', 'i').Normalize(NormalizationForm.FormD)
                .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                .Select(c => char.IsLetter(c) ? c : ' ')
                .ToArray();
            return new string(letters).Split(' ', StringSplitOptions.RemoveEmptyEntries).Where(w => !Titles.Contains(w)).ToList();
        }
    }
}
