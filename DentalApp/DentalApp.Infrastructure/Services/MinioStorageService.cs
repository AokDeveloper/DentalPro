using Amazon.S3;
using Amazon.S3.Model;
using Amazon.S3.Util;
using DentalApp.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Infrastructure.Services
{
    public class MinioStorageService : IFileStorageService
    {
        private readonly AmazonS3Client _s3Client;
        private readonly string _bucketName;
        private readonly AmazonS3Client? _publicSigner;
        private static readonly TimeSpan SignedUrlLifetime = TimeSpan.FromHours(1);

        public MinioStorageService(IConfiguration configuration)
        {
            var serviceUrl = configuration["Minio:ServiceUrl"];
            var accessKey = configuration["Minio:AccessKey"];
            var secretKey = configuration["Minio:SecretKey"];
            _bucketName = configuration["Minio:BucketName"];

            var config = new AmazonS3Config
            {
                ServiceURL = serviceUrl,
                ForcePathStyle = true // <-- MİNİO İÇİN BU AYAR ÇOK KRİTİK!
            };

            _s3Client = new AmazonS3Client(accessKey, secretKey, config);

            // Tarayicinin ulastigi genel adres (orn. https://klinik.ornek.com).
            // Imza bu adrese gore hesaplanir; Caddy /<bucket>/* isteklerini MinIO'ya iletir.
            var publicUrl = configuration["Minio:PublicUrl"];
            if (!string.IsNullOrWhiteSpace(publicUrl))
            {
                _publicSigner = new AmazonS3Client(accessKey, secretKey, new AmazonS3Config
                {
                    ServiceURL = publicUrl.TrimEnd('/'),
                    ForcePathStyle = true
                });
            }
        }

        public async Task DeleteAsync(string storedUrl)
        {
            if (string.IsNullOrEmpty(storedUrl))
                return;

            await _s3Client.DeleteObjectAsync(_bucketName, GetKey(storedUrl));
        }

        // Saklanan adres: {ServiceUrl}/{bucket}/{dosyaAdi}
        private string GetKey(string storedUrl)
        {
            var marker = $"/{_bucketName}/";
            var index = storedUrl.IndexOf(marker, StringComparison.Ordinal);
            return Uri.UnescapeDataString(index >= 0 ? storedUrl[(index + marker.Length)..] : storedUrl);
        }

        public string GetDisplayUrl(string? storedUrl)
        {
            if (string.IsNullOrEmpty(storedUrl) || _publicSigner is null)
                return storedUrl ?? string.Empty;

            // Saklanan adres: {ServiceUrl}/{bucket}/{dosyaAdi}
            var marker = $"/{_bucketName}/";
            var index = storedUrl.IndexOf(marker, StringComparison.Ordinal);
            var key = index >= 0 ? storedUrl[(index + marker.Length)..] : storedUrl;

            return _publicSigner.GetPreSignedURL(new GetPreSignedUrlRequest
            {
                BucketName = _bucketName,
                Key = Uri.UnescapeDataString(key),
                Verb = HttpVerb.GET,
                Expires = DateTime.UtcNow.Add(SignedUrlLifetime),
                Protocol = _publicSigner.Config.ServiceURL.StartsWith("https", StringComparison.OrdinalIgnoreCase)
                    ? Protocol.HTTPS : Protocol.HTTP
            });
        }

        public async Task<string> UploadAsync(Stream fileStream, string fileName, string contentType)
        {
            // --- YENİ EKLENEN KISIM: OTO-OLUŞTURMA ---
            // 1. Kova var mı kontrol et
            var bucketExists = await AmazonS3Util.DoesS3BucketExistV2Async(_s3Client, _bucketName);

            if (!bucketExists)
            {
                // 2. Yoksa oluştur
                var putBucketRequest = new PutBucketRequest
                {
                    BucketName = _bucketName,
                    UseClientRegion = true
                };
                await _s3Client.PutBucketAsync(putBucketRequest);
            }
            // -------------------------------------------

            var putRequest = new PutObjectRequest
            {
                BucketName = _bucketName,
                Key = fileName,
                InputStream = fileStream,
                ContentType = contentType
            };

            await _s3Client.PutObjectAsync(putRequest);

            return $"{_s3Client.Config.ServiceURL}/{_bucketName}/{fileName}";
        }
    }
}