using DentalApp.Infrastructure.Services;
using Microsoft.AspNetCore.StaticFiles;

namespace DentalApp.WebApi.Infrastructure
{
    public static class LocalFilesEndpoint
    {
        private static readonly FileExtensionContentTypeProvider ContentTypes = new();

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
                return Results.File(fullPath, contentType, enableRangeProcessing: true);
            }).AllowAnonymous();
        }
    }
}
