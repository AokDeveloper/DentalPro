import { MonoTypeOperatorFunction, fromEvent, merge, retry, take, throwError, timer } from 'rxjs';

/** İstek sunucuya ulaşamadı: internet bağlantısı koptu (0) ya da Cloudflare veya Caddy o an sunucuya erişemedi (502 ve üstü) */
export function isUnreachable(err: any): boolean {
    return err?.status === 0 || err?.status >= 502;
}

/** Sunucuya ulaşamayan isteği yaklaşık 7 saniye içinde üç kez daha dener, internet geri gelince beklemez. Diğer hataları hemen iletir. */
export function retryUnreachable<T>(): MonoTypeOperatorFunction<T> {
    return retry({
        count: 3,
        delay: (err, attempt) => isUnreachable(err)
            ? merge(timer(500 * attempt * attempt), fromEvent(window, 'online')).pipe(take(1))
            : throwError(() => err)
    });
}

/**
 * Sunucunun döndüğü hatayı kullanıcıya gösterilecek tek bir metne çevirir.
 * Önce doğrulama hataları (alan bazlı), sonra iş kuralı mesajı (detail) okunur.
 * Beklenmeyen sunucu hatalarında (500) ayrıntı gösterilmez, verilen yedek metin kullanılır.
 */
export function getErrorMessage(err: any, fallback: string): string {
    const body = err?.error;
    const fieldErrors = body?.errors ? Object.values(body.errors).flat() : [];
    if (fieldErrors.length > 0) return String(fieldErrors[0]);
    if (body?.detail && err.status !== 500) return body.detail;
    return fallback;
}
