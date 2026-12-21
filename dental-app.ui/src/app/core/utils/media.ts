import { DestroyRef, Signal, inject, signal } from '@angular/core';

/** Telefon düzeni (alt menü, kart listeleri, tam ekran pencereler) bu genişliğin altında */
export const PHONE_QUERY = '(max-width: 767.98px)';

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
