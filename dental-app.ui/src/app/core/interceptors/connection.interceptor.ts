import { HttpInterceptorFn } from '@angular/common/http';
import { retryUnreachable } from '../utils/http-error';

/**
 * İnternet bir an kopunca ya da sunucu yeniden başlarken ekranlar boş kalmasın diye veri okuyan istekler yeniden denenir.
 * Kaydeden istekler (POST, PUT, DELETE) iki kez işlenmesin diye burada denenmez.
 */
export const connectionInterceptor: HttpInterceptorFn = (req, next) => {
  // Service worker'dan geçen istekte bağlantı hatası "504 Gateway Timeout" gibi görünür ve gerçek neden konsola yazılmaz
  const response$ = next(req.clone({ setHeaders: { 'ngsw-bypass': 'true' } }));
  return req.method === 'GET' ? response$.pipe(retryUnreachable()) : response$;
};
