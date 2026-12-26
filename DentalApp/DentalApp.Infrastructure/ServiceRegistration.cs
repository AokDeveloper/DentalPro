using DentalApp.Application.Common.Interfaces;
using DentalApp.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Infrastructure
{
    public static class ServiceRegistration
    {
       
        public static void AddInfrastructureServices(this IServiceCollection services)
        {
           
            // Storage:Provider = "Local" ise dosyalar sunucu diskinde, aksi halde MinIO'da saklanir.
            services.AddSingleton<LocalFileStorageService>();
            services.AddScoped<IFileStorageService>(sp =>
                string.Equals(sp.GetRequiredService<IConfiguration>()["Storage:Provider"], "Local", StringComparison.OrdinalIgnoreCase)
                    ? sp.GetRequiredService<LocalFileStorageService>()
                    : ActivatorUtilities.CreateInstance<MinioStorageService>(sp));
            services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
            services.AddSingleton<IPatientSheetService, PatientSheetService>();
        }
    }
}