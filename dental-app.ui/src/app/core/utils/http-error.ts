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
