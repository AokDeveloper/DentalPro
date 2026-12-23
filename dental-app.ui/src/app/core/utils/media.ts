import { DestroyRef, Signal, inject, signal } from '@angular/core';

/** Telefon düzeni (alt menü, kart listeleri, alttan açılan pencereler) bu genişliğin altında */
export const PHONE_QUERY = '(max-width: 767.98px)';

/** Telefon düzeni ya da parmakla kullanılan tablet (_primeng.scss'te $touch): tarih ve fotoğraf alanları, kısayollar buna bakar */
export const TOUCH_QUERY = `${PHONE_QUERY}, (pointer: coarse)`;

/** Cihazın kendisi telefon ya da tablet mi; iPad kendini Mac olarak tanıttığı için dokunmatiğe de bakılır */
export const MOBILE_DEVICE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/**
 * CSS medya sorgusunun sonucunu sinyal olarak verir; telefon döndürülünce veya pencere boyutu değişince güncellenir.
 * Bileşenin alan tanımında çağrılmalı: isPhone = mediaQuery(PHONE_QUERY);
 */
export function mediaQuery(query: string): Signal<boolean> {
  const list = window.matchMedia(query);
  const matches = signal(list.matches);
  const onChange = (e: MediaQueryListEvent) => matches.set(e.matches);
  list.addEventListener('change', onChange);
  inject(DestroyRef).onDestroy(() => list.removeEventListener('change', onChange));
  return matches.asReadonly();
}
