using DentalApp.Domain.DomainExceptionHandler;
using Microsoft.AspNetCore.Identity;

namespace DentalApp.Application.Common.Identity
{
    public static class IdentityResultExtensions
    {
        /// <summary>Kullanıcı kaydedilemediyse nedenlerini kullanıcıya gösterilecek hata olarak fırlatır. Metinler TurkishIdentityErrors'dan gelir.</summary>
        public static void EnsureSucceeded(this IdentityResult result)
        {
            // Kullanıcı adı e-posta ile aynı olduğu için bir sorun iki kez bildirilebilir
            if (!result.Succeeded)
                throw new InvalidActionException(string.Join(" ", result.Errors.Select(e => e.Description).Distinct()));
        }
    }
}
