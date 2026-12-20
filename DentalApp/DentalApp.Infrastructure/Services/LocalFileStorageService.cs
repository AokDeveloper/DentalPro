using DentalApp.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace DentalApp.Infrastructure.Services
{
    /// <summary>
    /// Dosyalari sunucunun kendi diskinde saklar (Storage:Provider = "Local").
    /// Tek makinede calisan kurulumlar icin MinIO'ya gerek birakmaz.
    /// Dosyalar herkese acik degildir: API, 1 saat gecerli imzali adresler uretir
    /// ve /api/files/... endpoint'i imzayi dogrulamadan dosya vermez.
    /// </summary>
    public class LocalFileStorageService : IFileStorageService
    {
        public const string Scheme = "local://";
        private static readonly Regex SafeKey = new(@"^[A-Za-z0-9][A-Za-z0-9._\-/]*$", RegexOptions.Compiled);
        private static readonly TimeSpan SignedUrlLifetime = TimeSpan.FromHours(1);

        private readonly string _rootPath;
        private readonly string _publicBasePath;
        private readonly byte[] _signingKey;

        public LocalFileStorageService(IConfiguration configuration)
        {
            _rootPath = Path.GetFullPath(configuration["Storage:LocalPath"] ?? "uploads");
            _publicBasePath = (configuration["Storage:PublicBasePath"] ?? "/api/files").TrimEnd('/');

            var secret = configuration["JwtSettings:Secret"];
            if (string.IsNullOrEmpty(secret))
                throw new InvalidOperationException("JwtSettings:Secret tanimli degil.");
            // JWT anahtarindan, dosya imzalari icin ayri bir anahtar turet
            _signingKey = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes("dentalapp-file-urls"));

            Directory.CreateDirectory(_rootPath);
        }

        public async Task<string> UploadAsync(Stream fileStream, string fileName, string contentType)
        {
            var fullPath = ResolvePath(fileName)
                ?? throw new ArgumentException("Gecersiz dosya adi.", nameof(fileName));

            Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
            await using (var target = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true))
            {
                await fileStream.CopyToAsync(target);
            }
            return Scheme + fileName;
        }

        public Task DeleteAsync(string storedUrl)
        {
            if (string.IsNullOrEmpty(storedUrl) || !storedUrl.StartsWith(Scheme, StringComparison.Ordinal))
                return Task.CompletedTask;

            var fullPath = ResolvePath(storedUrl[Scheme.Length..]);
            if (fullPath != null && File.Exists(fullPath))
                File.Delete(fullPath);
            return Task.CompletedTask;
        }

        public string GetDisplayUrl(string? storedUrl)
        {
            if (string.IsNullOrEmpty(storedUrl) || !storedUrl.StartsWith(Scheme, StringComparison.Ordinal))
                return storedUrl ?? string.Empty;

            var key = storedUrl[Scheme.Length..];
            var expires = DateTimeOffset.UtcNow.Add(SignedUrlLifetime).ToUnixTimeSeconds();
            var escapedKey = string.Join('/', key.Split('/').Select(Uri.EscapeDataString));
            return $"{_publicBasePath}/{escapedKey}?exp={expires}&sig={Sign(key, expires)}";
        }

        /// <summary>Imza gecerliyse dosyanin tam yolunu, degilse null doner.</summary>
        public string? TryGetSignedFile(string key, string? exp, string? sig)
        {
            if (string.IsNullOrEmpty(sig) || !long.TryParse(exp, NumberStyles.None, CultureInfo.InvariantCulture, out var expires))
                return null;
            if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() > expires)
                return null;

            var expected = Encoding.ASCII.GetBytes(Sign(key, expires));
            if (!CryptographicOperations.FixedTimeEquals(expected, Encoding.ASCII.GetBytes(sig)))
                return null;

            var fullPath = ResolvePath(key);
            return fullPath != null && File.Exists(fullPath) ? fullPath : null;
        }

        private string Sign(string key, long expires)
        {
            var mac = HMACSHA256.HashData(_signingKey, Encoding.UTF8.GetBytes($"{key}\n{expires}"));
            return Convert.ToBase64String(mac).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        }

        // Dizin disina cikmaya (../) karsi koruma
        private string? ResolvePath(string key)
        {
            if (!SafeKey.IsMatch(key) || key.Contains("..", StringComparison.Ordinal))
                return null;
            var fullPath = Path.GetFullPath(Path.Combine(_rootPath, key));
            return fullPath.StartsWith(_rootPath + Path.DirectorySeparatorChar, StringComparison.Ordinal) ? fullPath : null;
        }
    }
}
