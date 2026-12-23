using Microsoft.AspNetCore.Identity;

namespace DentalApp.WebApi.Infrastructure
{
    /// <summary>ASP.NET Identity'nin kullanıcıya gösterilen hatalarının Türkçesi. Kullanıcı adı e-postanın kendisidir.</summary>
    public class TurkishIdentityErrors : IdentityErrorDescriber
    {
        private const string EmailTaken = "Bu e-posta adresiyle zaten bir hesap var.";
        private const string EmailInvalid = "Geçerli bir e-posta adresi yazın.";

        public override IdentityError DuplicateEmail(string email) => Error(nameof(DuplicateEmail), EmailTaken);
        public override IdentityError DuplicateUserName(string userName) => Error(nameof(DuplicateUserName), EmailTaken);
        public override IdentityError InvalidEmail(string? email) => Error(nameof(InvalidEmail), EmailInvalid);
        public override IdentityError InvalidUserName(string? userName) => Error(nameof(InvalidUserName), EmailInvalid);
        public override IdentityError PasswordMismatch() => Error(nameof(PasswordMismatch), "Eski şifreniz yanlış.");
        public override IdentityError PasswordTooShort(int length) => Error(nameof(PasswordTooShort), $"Şifre en az {length} karakter olmalı.");
        public override IdentityError ConcurrencyFailure() => Error(nameof(ConcurrencyFailure), "Bu kullanıcı az önce değiştirildi. Sayfayı yenileyip tekrar deneyin.");

        private static IdentityError Error(string code, string description) => new() { Code = code, Description = description };
    }
}
