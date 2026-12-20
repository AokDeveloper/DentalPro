namespace DentalApp.Application.Common.Files
{
    /// <summary>
    /// Yuklenen dosyanin gercekten bir resim (JPEG, PNG, WebP) oldugunu dosyanin ilk baytlarina bakarak dogrular.
    /// Uzantiya veya tarayicinin gonderdigi Content-Type'a guvenilmez: .html veya .svg gibi dosyalar
    /// ayni alan adindan sunulursa icindeki script calisabilir (XSS).
    /// </summary>
    public static class ImageFileValidator
    {
        public const long MaxFileSizeBytes = 20 * 1024 * 1024; // 20 MB

        /// <summary>Dosya izin verilen bir resimse (uzanti, Content-Type) doner, degilse null.</summary>
        public static (string Extension, string ContentType)? Detect(ReadOnlySpan<byte> header)
        {
            // JPEG: FF D8 FF
            if (header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
                return (".jpg", "image/jpeg");

            // PNG: 89 50 4E 47 0D 0A 1A 0A
            if (header.Length >= 8 && header[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
                return (".png", "image/png");

            // WebP: "RIFF" .... "WEBP"
            if (header.Length >= 12 && header[..4].SequenceEqual("RIFF"u8) && header[8..12].SequenceEqual("WEBP"u8))
                return (".webp", "image/webp");

            return null;
        }

        /// <summary>
        /// Akisin basindan resim turunu tespit eder ve akisi basa sarar.
        /// Akis geri sarilamiyorsa (seekable degilse) bellege kopyalanmis yeni bir akis doner.
        /// </summary>
        public static async Task<(Stream Stream, string Extension, string ContentType)?> DetectAsync(Stream stream, CancellationToken cancellationToken)
        {
            if (!stream.CanSeek)
            {
                var buffer = new MemoryStream();
                await stream.CopyToAsync(buffer, cancellationToken);
                if (buffer.Length > MaxFileSizeBytes)
                    return null;
                buffer.Position = 0;
                stream = buffer;
            }
            else if (stream.Length - stream.Position > MaxFileSizeBytes)
            {
                return null;
            }

            var start = stream.Position;
            var header = new byte[12];
            var read = 0;
            while (read < header.Length)
            {
                var n = await stream.ReadAsync(header.AsMemory(read), cancellationToken);
                if (n == 0) break;
                read += n;
            }
            stream.Position = start;

            var detected = Detect(header.AsSpan(0, read));
            return detected is null ? null : (stream, detected.Value.Extension, detected.Value.ContentType);
        }
    }
}
