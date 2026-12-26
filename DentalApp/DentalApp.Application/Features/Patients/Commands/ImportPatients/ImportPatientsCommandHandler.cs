using DentalApp.Application.Common.Interfaces;
using DentalApp.Application.Common.Time;
using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace DentalApp.Application.Features.Patients.Commands.ImportPatients
{
    public class ImportPatientsCommandHandler : IRequestHandler<ImportPatientsCommand, ImportPatientsResponse>
    {
        private const int MaxRows = 5000;
        private const int NameMaxLength = 50;
        // Tarih hücresine yalnızca yıl yazılırsa Excel onu 1905 yılından bir gün sayar
        private const int MinBirthYear = 1910;
        private static readonly string[] DateFormats = { "d.M.yyyy", "d/M/yyyy", "d-M-yyyy", "yyyy-M-d" };

        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPatientSheetService _sheetService;

        public ImportPatientsCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService, IPatientSheetService sheetService)
        {
            _context = context;
            _currentUserService = currentUserService;
            _sheetService = sheetService;
        }

        public async Task<ImportPatientsResponse> Handle(ImportPatientsCommand request, CancellationToken cancellationToken)
        {
            var doctorId = _currentUserService.GetRequiredDoctorId();

            var rows = _sheetService.Read(request.File);
            if (rows.Count == 0)
                throw new InvalidActionException("Dosyada doldurulmuş hasta satırı yok.");
            if (rows.Count > MaxRows)
                throw new InvalidActionException($"Bir dosyada en fazla {MaxRows} hasta olabilir. Listeyi birkaç dosyaya bölüp yükleyin.");

            var tckns = rows.Select(r => r.Tckn).Where(IsTckn).Distinct().ToList();
            // Silinmiş kayıtlar da tekil indekse takıldığı için sorgu filtresi kapatılır
            var registered = await _context.Patients
                .IgnoreQueryFilters()
                .Where(p => tckns.Contains(p.TCKN))
                .Select(p => new { p.TCKN, p.IsDeleted, p.DoctorId })
                .ToDictionaryAsync(p => p.TCKN, cancellationToken);

            var today = DateOnly.FromDateTime(TurkeyTime.Today);
            var firstRows = new Dictionary<string, int>();
            var errors = new List<ImportRowError>();
            var ready = new List<(PatientSheetRow Row, DateOnly BirthDate, string PhoneNumber)>();
            var alreadyRegistered = 0;

            foreach (var row in rows)
            {
                var birthDate = ParseDate(row.BirthDate);
                var phoneNumber = PhoneNumbers.Format(row.PhoneNumber);
                var problems = Problems(row, birthDate, phoneNumber, today).ToList();

                if (IsTckn(row.Tckn) && !firstRows.TryAdd(row.Tckn, row.RowNumber))
                {
                    problems.Add($"Aynı TC kimlik no {firstRows[row.Tckn]}. satırda da var.");
                }
                else if (registered.TryGetValue(row.Tckn, out var existing))
                {
                    if (!existing.IsDeleted && existing.DoctorId == doctorId)
                    {
                        alreadyRegistered++;
                        continue;
                    }
                    problems.Add(UniqueTckn.TakenReason(existing.IsDeleted, false));
                }

                if (problems.Count > 0)
                    errors.Add(new ImportRowError(row.RowNumber, $"{row.FirstName} {row.LastName}".Trim(), string.Join(" ", problems)));
                else
                    ready.Add((row, birthDate!.Value, phoneNumber!));
            }

            var supervisors = await MatchSupervisorsAsync(ready.Select(r => r.Row.Supervisor), request.SupervisorChoices, cancellationToken);

            if (request.Save && ready.Count > 0)
            {
                var supervisorIds = supervisors.ToDictionary(s => s.Name, s => s.SupervisorId);
                _context.Patients.AddRange(ready.Select(r => new Patient(r.Row.FirstName, r.Row.LastName, r.Row.Tckn, r.PhoneNumber, r.BirthDate,
                    doctorId, supervisorIds.GetValueOrDefault(r.Row.Supervisor), null)));
                await _context.SaveChangesAsync(cancellationToken);
            }

            return new ImportPatientsResponse(ready.Count, alreadyRegistered, errors, supervisors);
        }

        /// <summary>Hasta formundaki kuralların aynısı</summary>
        private static IEnumerable<string> Problems(PatientSheetRow row, DateOnly? birthDate, string? phoneNumber, DateOnly today)
        {
            if (row.FirstName.Length == 0) yield return "Ad boş.";
            if (row.FirstName.Length > NameMaxLength) yield return $"Ad en fazla {NameMaxLength} karakter olabilir.";
            if (row.LastName.Length == 0) yield return "Soyad boş.";
            if (row.LastName.Length > NameMaxLength) yield return $"Soyad en fazla {NameMaxLength} karakter olabilir.";

            if (row.Tckn.Length == 0) yield return "TC kimlik no boş.";
            else if (!row.Tckn.All(char.IsAsciiDigit)) yield return "TC kimlik no yalnızca rakamlardan oluşmalı.";
            else if (row.Tckn.Length != 11) yield return $"TC kimlik no 11 hane olmalı, {row.Tckn.Length} hane yazılmış.";

            if (row.BirthDate.Length == 0) yield return "Doğum tarihi boş.";
            else if (birthDate == null) yield return $"Doğum tarihi anlaşılamadı: \"{row.BirthDate}\". 25.03.2010 gibi yazın.";
            else if (birthDate > today || birthDate.Value.Year < MinBirthYear) yield return $"Doğum tarihi hatalı: {birthDate:dd.MM.yyyy}.";

            // Alan kodları 2, 3 ve 4, cep numaraları 5, özel numaralar 8 ile başlar; hasta formu da yalnızca bunları kabul eder
            if (row.PhoneNumber.Length == 0) yield return "Telefon boş.";
            else if (phoneNumber == null || !"23458".Contains(phoneNumber[1])) yield return $"Telefon numarası hatalı: \"{row.PhoneNumber}\". 10 haneli yazın.";
        }

        private async Task<List<ImportSupervisor>> MatchSupervisorsAsync(IEnumerable<string> names, Dictionary<string, Guid?> choices, CancellationToken cancellationToken)
        {
            var active = await _context.Supervisors
                .Where(s => !s.IsDeleted) // Pasif danışman yeni hastalarda seçilemez
                .Select(s => new { s.Id, s.FullName })
                .ToListAsync(cancellationToken);
            var activeIds = active.Select(s => s.Id).ToHashSet();
            var matcher = new SupervisorMatcher(active.Select(s => (s.Id, s.FullName)));

            return names
                .Where(n => n.Length > 0)
                .GroupBy(n => n)
                .Select(g =>
                {
                    if (!choices.TryGetValue(g.Key, out var id)) return new ImportSupervisor(g.Key, g.Count(), matcher.Match(g.Key));
                    if (id != null && !activeIds.Contains(id.Value))
                        throw new InvalidActionException("Seçilen danışman artık listede yok. Dosyayı yeniden seçip tekrar deneyin.");
                    return new ImportSupervisor(g.Key, g.Count(), id);
                })
                .OrderByDescending(s => s.PatientCount)
                .ToList();
        }

        private static bool IsTckn(string value) => value.Length == 11 && value.All(char.IsAsciiDigit);

        private static DateOnly? ParseDate(string value) =>
            DateOnly.TryParseExact(value.Replace(" ", ""), DateFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date) ? date : null;
    }
}
