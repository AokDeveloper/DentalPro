using DentalApp.Domain.Common;
using FastEndpoints;

namespace DentalApp.WebApi.Endpoints.Admin
{
    /// <summary>Yönetici Paneli'nin bütün uçları /api/admin altındadır ve yalnızca admin rolüne açıktır. Diğer kullanıcılar 403 alır.</summary>
    public sealed class AdminGroup : Group
    {
        public AdminGroup() => Configure("api/admin", ep => ep.Roles(AppRoles.Admin));
    }
}
