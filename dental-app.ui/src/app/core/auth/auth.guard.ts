import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Angular 15+ ile gelen yeni nesil, fonksiyonel Guard yapısı
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Eğer kullanıcı giriş yapmışsa (token varsa) içeri al
  if (authService.isAuthenticated()) {
    return true; 
  }

  // Giriş yapmamışsa giriş ekranına gönder; girişten sonra açmak istediği sayfaya dönülür
  return router.createUrlTree(['/login'], state.url && state.url !== '/' ? { queryParams: { returnUrl: state.url } } : {});
};

/** Yönetici Paneli'nin adresini açan, admin değilse ana sayfaya gider */
export const adminGuard: CanActivateFn = () => inject(AuthService).isAdmin() || inject(Router).createUrlTree(['/']);
