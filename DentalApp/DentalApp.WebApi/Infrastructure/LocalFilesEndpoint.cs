using DentalApp.Infrastructure.Services;
using Microsoft.AspNetCore.StaticFiles;

namespace DentalApp.WebApi.Infrastructure
{
    public static class LocalFilesEndpoint
    {
        private static readonly FileExtensionContentTypeProvider ContentTypes = new();
        private static readonly HashSet<string> SafeInlineTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            "image/jpeg", "image/png", "image/webp"
        };

        /// <summary>
        /// Diskte saklanan dosyalari (hasta fotograflari) imzali adreslerle sunar.
        /// Adresleri LocalFileStorageService.GetDisplayUrl uretir; imza 1 saat gecerlidir.
        /// </summary>
        public static void MapLocalFiles(this WebApplication app)
        {
            app.MapGet("/api/files/{**key}", (string key, string? exp, string? sig, HttpContext http, LocalFileStorageService storage) =>
            {
                var fullPath = storage.TryGetSignedFile(key, exp, sig);
                if (fullPath is null)
                    return Results.NotFound();

                if (!ContentTypes.TryGetContentType(fullPath, out var contentType))
                    contentType = "application/octet-stream";

                http.Response.Headers.CacheControl = "private, max-age=3600";
                // Ikinci savunma hatti: dosya tarayicida script calistiramasin
                http.Response.Headers.ContentSecurityPolicy = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox";
                http.Response.Headers.XContentTypeOptions = "nosniff";

                // Sadece resimler sayfada gosterilir; baska her sey (eski yuklemeler dahil) indirme olarak verilir
                if (!SafeInlineTypes.Contains(contentType))
                    return Results.File(fullPath, "application/octet-stream", Path.GetFileName(fullPath));

                return Results.File(fullPath, contentType, enableRangeProcessing: true);
            }).AllowAnonymous();
        }
    }
}
