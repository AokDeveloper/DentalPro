using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;

namespace DentalApp.Domain.Entities
{
    // IdentityUser'dan miras alıyoruz, böylece şifreleme, email onayı vb. hazır geliyor.
    public class AppUser : IdentityUser
    {
        public string FullName { get; set; }

        /// <summary>Yönetici, doktor bilgilerini girip kaydı tamamlayana kadar false kalır ve kullanıcı giriş yapamaz.</summary>
        public bool IsApproved { get; set; }

        /// <summary>Türkiye saatiyle. Bu alan eklenmeden önce açılmış hesaplarda boştur.</summary>
        public DateTime? RegisteredOn { get; set; }
    }
}