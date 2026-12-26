using ClosedXML.Excel;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using System.Globalization;
using System.Text.RegularExpressions;

namespace DentalApp.Infrastructure.Services
{
    public class PatientSheetService : IPatientSheetService
    {
        private const int TemplateRows = 5000;
        private static readonly CultureInfo Turkish = CultureInfo.GetCultureInfo("tr-TR");

        private static readonly string[] Headers = { "Ad", "Soyad", "TC kimlik no", "Doğum tarihi", "Telefon", "Danışman hoca" };
        private const int RequiredHeaders = 4;

        public byte[] CreateTemplate(IReadOnlyList<string> supervisorNames)
        {
            using var workbook = new XLWorkbook();
            var sheet = workbook.AddWorksheet("Hastalar");
            var widths = new[] { 22, 22, 18, 16, 20, 34 };
            for (var i = 0; i < Headers.Length; i++)
            {
                var header = sheet.Cell(1, i + 1);
                header.Value = i < RequiredHeaders ? Headers[i] + " *" : Headers[i];
                sheet.Column(i + 1).Width = widths[i];
            }
            var headerRow = sheet.Range(1, 1, 1, Headers.Length);
            headerRow.Style.Font.SetBold().Font.SetFontColor(XLColor.White).Fill.SetBackgroundColor(XLColor.FromHtml("#1B1F3B"));
            headerRow.Style.Alignment.SetVertical(XLAlignmentVerticalValues.Center);
            sheet.Row(1).Height = 24;
            sheet.SheetView.FreezeRows(1);

            // Yazı biçimi olmazsa Excel uzun numaraları yuvarlar ve baştaki 0'ı siler
            sheet.Range(2, 3, TemplateRows + 1, 3).Style.NumberFormat.Format = "@";
            sheet.Range(2, 4, TemplateRows + 1, 4).Style.NumberFormat.Format = "dd.mm.yyyy";
            sheet.Range(2, 5, TemplateRows + 1, 5).Style.NumberFormat.Format = "@";

            var tckn = sheet.Range(2, 3, TemplateRows + 1, 3).CreateDataValidation();
            tckn.TextLength.EqualTo(11);
            tckn.ErrorTitle = "TC kimlik no";
            tckn.ErrorMessage = "TC kimlik no 11 hane olmalı.";

            var birthDate = sheet.Range(2, 4, TemplateRows + 1, 4).CreateDataValidation();
            birthDate.Date.Between(new DateTime(1910, 1, 1), new DateTime(2100, 1, 1));
            birthDate.ErrorTitle = "Doğum tarihi";
            birthDate.ErrorMessage = "Tarihi gün, ay ve yıl olarak yazın. Örnek: 25.03.2010";

            var notes = workbook.AddWorksheet("Açıklama");
            notes.Column(1).Width = 20;
            notes.Column(2).Width = 80;
            var lines = new (string Name, string Text)[]
            {
                ("Nasıl doldurulur?", "\"Hastalar\" sayfasında her satıra bir hasta yazın. Yıldızlı sütunlar zorunlu, başlık satırını değiştirmeyin."),
                ("Ad", "Hastanın adı. Örnek: Ayşe Nur"),
                ("Soyad", "Hastanın soyadı. Örnek: Yılmaz"),
                ("TC kimlik no", "11 hane. Listenizde zaten olan hastalar tekrar eklenmez."),
                ("Doğum tarihi", "Gün, ay, yıl. Örnek: 25.03.2010"),
                ("Telefon", "İsteğe bağlı. 10 hane. Örnek: 5321234567. Başında 0 ya da +90 olabilir."),
                ("Danışman hoca", "İsteğe bağlı. Listeden seçin ya da adını yazın. Örnek: Prof. Dr. Ad Soyad")
            };
            for (var i = 0; i < lines.Length; i++)
            {
                notes.Cell(i + 1, 1).Value = lines[i].Name;
                notes.Cell(i + 1, 2).Value = lines[i].Text;
            }
            notes.Column(1).Style.Font.SetBold();
            notes.Column(2).Style.Alignment.SetWrapText();
            notes.Columns(1, 2).Style.Alignment.SetVertical(XLAlignmentVerticalValues.Top);

            if (supervisorNames.Count > 0)
            {
                var list = workbook.AddWorksheet("Danışman hocalar");
                list.Column(1).Width = 40;
                for (var i = 0; i < supervisorNames.Count; i++)
                    list.Cell(i + 1, 1).Value = supervisorNames[i];

                var supervisor = sheet.Range(2, 6, TemplateRows + 1, 6).CreateDataValidation();
                supervisor.List(list.Range(1, 1, supervisorNames.Count, 1), true);
                // Listede olmayan ad da yazılabilir, yüklerken eşleştirilir
                supervisor.ErrorStyle = XLErrorStyle.Information;
                supervisor.ErrorTitle = "Danışman hoca";
                supervisor.ErrorMessage = "Bu ad listede yok. Hastaları yüklerken hangi hoca olduğu sorulacak.";
            }

            using var file = new MemoryStream();
            workbook.SaveAs(file);
            return file.ToArray();
        }

        public List<PatientSheetRow> Read(Stream file)
        {
            using var workbook = Open(file);
            foreach (var sheet in workbook.Worksheets)
            {
                var columns = FindColumns(sheet);
                if (columns.Take(RequiredHeaders).All(c => c == 0)) continue;

                var missing = Headers.Take(RequiredHeaders).Where((_, i) => columns[i] == 0).ToList();
                if (missing.Count > 0)
                    throw new InvalidActionException($"Dosyada şu sütun bulunamadı: {string.Join(", ", missing)}. Başlık satırı şablondaki gibi olmalı.");

                string Text(IXLRow row, int column) => columns[column] == 0 ? string.Empty : CellText(row.Cell(columns[column]));
                return sheet.RowsUsed(XLCellsUsedOptions.Contents)
                    .Where(r => r.RowNumber() > 1)
                    .Select(r => new PatientSheetRow(r.RowNumber(), Text(r, 0), Text(r, 1), Text(r, 2).Replace(" ", ""), Text(r, 3), Text(r, 4), Text(r, 5)))
                    .Where(r => (r.FirstName + r.LastName + r.Tckn + r.BirthDate + r.PhoneNumber).Length > 0)
                    .ToList();
            }
            throw new InvalidActionException("Bu dosya hasta şablonuna benzemiyor. Boş şablonu indirip onu doldurun.");
        }

        private static XLWorkbook Open(Stream file)
        {
            try
            {
                return new XLWorkbook(file);
            }
            catch (Exception ex) when (ex is not OutOfMemoryException)
            {
                // Eski .xls, şifreli ya da bozuk dosyalar farklı türden hatalar verir
                throw new InvalidActionException("Dosya açılamadı. Excel'de \"Farklı Kaydet\" ile .xlsx olarak kaydedip tekrar deneyin.");
            }
        }

        /// <summary>Başlıkların ilk satırdaki sütun numaraları, bulunamayan 0. Sıraları, yıldızları ve harf büyüklüğü önemsizdir.</summary>
        private static int[] FindColumns(IXLWorksheet sheet)
        {
            static string Key(string text) => Regex.Replace(text.ToLower(Turkish), @"[^\p{L}]", "");

            var found = new Dictionary<string, int>();
            foreach (var cell in sheet.Row(1).CellsUsed(XLCellsUsedOptions.Contents))
                found.TryAdd(Key(CellText(cell)), cell.Address.ColumnNumber);
            return Headers.Select(h => found.GetValueOrDefault(Key(h))).ToArray();
        }

        private static string CellText(IXLCell cell)
        {
            var value = cell.HasFormula ? cell.CachedValue : cell.Value;
            var text = value.Type switch
            {
                XLDataType.Text => value.GetText(),
                XLDataType.DateTime => value.GetDateTime().ToString("dd.MM.yyyy", CultureInfo.InvariantCulture),
                // Yazı yerine sayı olarak girilmiş TC kimlik no ve telefon "5,3E+09" gibi değil, tam okunsun
                XLDataType.Number => value.GetNumber().ToString("0.##", CultureInfo.InvariantCulture),
                _ => string.Empty
            };
            // Başka yerden yapıştırılan adlardaki görünmez karakterler ve art arda boşluklar temizlenir
            return Regex.Replace(Regex.Replace(text, @"\p{Cf}", ""), @"\s+", " ").Trim();
        }
    }
}
