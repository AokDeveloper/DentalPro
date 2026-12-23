import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { NEVER, catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { reloadForAccessLogin } from '../auth/access-session';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  
  // Cloudflare Access, doğrulama süresi dolunca bu başlığı taşıyan isteklere giriş sayfasına
  // yönlendirme yerine 401 döner; yönlendirmeyi tarayıcı engeller ve hata "bağlantı yok" gibi görünür
  req = req.clone({ setHeaders: { 'X-Requested-With': 'XMLHttpRequest' } });

  // 1. İstisna: Giriş ve kayıt aşamasında token gerekmediği için direkt pas geçiyoruz
  if (/\/api\/auth\/(login|register)$/.test(req.url)) {
      return next(req).pipe(
        catchError((error: HttpErrorResponse) =>
          // API yanlış şifrede 401 dönmez; buradaki 401 Cloudflare Access'ten gelir
          error.status === 401 && reloadForAccessLogin() ? NEVER : throwError(() => error))
      );
  }

  // 2. Token'ı hafızadan alıyoruz
  const token = localStorage.getItem('token');

  // 3. Token varsa isteği klonlayıp Authorization başlığını ekliyoruz
  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // Router'ı fonksiyonel yapıya uygun şekilde inject ediyoruz
  const router = inject(Router);
  const authService = inject(AuthService);

  // 4. İsteği yola çıkarıyor ve olası sunucu hatalarını (401) dinliyoruz
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Eğer backend "Yetkisiz Erişim" (Süresi dolmuş token) derse:
      if (error.status === 401) {
        // Token'ın süresi dolmamışken gelen 401 büyük olasılıkla Cloudflare Access'tendir: uygulama
        // oturumu silinmeden sayfa yenilenir. NEVER: yenilenirken ekranda hata uyarısı çıkmasın
        if (authService.isAuthenticated() && reloadForAccessLogin()) return NEVER;

        localStorage.removeItem('token');
        localStorage.removeItem('doctorId'); // Varsa diğer verileri de temizle
        // Giriş ekranı "oturum süresi doldu" der; girişten sonra aynı sayfaya dönülür
        if (!router.url.startsWith('/login')) {
          router.navigate(['/login'], { queryParams: { expired: 1, returnUrl: router.url !== '/' ? router.url : null } });
        }
      }
      
      // Hatayı uygulamanın geri kalanına fırlat ki ekranda (Toast vb.) gösterilebilsin
      return throwError(() => error);
    })
  );
};