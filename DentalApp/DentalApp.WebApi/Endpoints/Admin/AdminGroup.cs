using FastEndpoints;

namespace DentalApp.WebApi.Endpoints.Admin
{
    /// <summary>
    /// Yonetici Paneli'nin butun uclari /api/admin altindadir ve ayni kurallara uyar.
    /// Simdilik giris yapan herkese acik; admin rolu gelince kisitlama yalnizca buraya eklenir (ep.Roles).
    /// </summary>
    public sealed class AdminGroup : Group
    {
        public AdminGroup() => Configure("api/admin", ep => { });
    }
}
