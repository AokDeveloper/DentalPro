const RELOAD_KEY = 'accessReloadAt';
/** Bu süre içinde ikinci kez yenilenmez; 401 başka bir nedenle geliyorsa sayfa döngüye girmez */
const RELOAD_GUARD_MS = 60_000;
/** Aynı anda birden çok istek 401 alırsa ilki yeniler, diğerleri de yenilemeyi bekler */
let reloading = false;

/**
 * Cloudflare Access doğrulaması dolduğunda sayfayı yeniler. Doğrulama ekranını yalnızca tam sayfa
 * yüklemesi gösterebilir (ngsw-config.json: navigationRequestStrategy "freshness").
 * Yenileme başlatıldıysa true döner.
 */
export function reloadForAccessLogin(): boolean {
    if (reloading) return true;
    try {
        const last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
        if (Date.now() - last < RELOAD_GUARD_MS) return false;
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
        return false; // Döngü koruması kurulamıyorsa yenileme
    }
    reloading = true;
    window.location.reload();
    return true;
}
