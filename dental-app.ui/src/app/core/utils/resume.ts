import { DestroyRef, inject } from '@angular/core';

/** Bundan kısa ayrılıklarda (WhatsApp'a geçip dönmek gibi) ekran olduğu gibi kalır */
const AWAY_MS = 2 * 60_000;

/**
 * Uygulama telefonda gün boyu açık kalır, bu arada bilgisayardan randevu eklenmiş olabilir.
 * Bir süre arkada kalıp öne gelince verilen işle ekran sessizce tazelenir. Bileşenin yapıcısında çağrılmalı.
 */
export function onReturn(refresh: () => void) {
  let leftAt = 0;
  const onChange = () => {
    if (document.hidden) leftAt = Date.now();
    else if (leftAt && Date.now() - leftAt > AWAY_MS) refresh();
  };
  document.addEventListener('visibilitychange', onChange);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', onChange));
}
