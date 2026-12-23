import { Signal, computed } from '@angular/core';
import { OverlayOptions } from 'primeng/api';

import { mediaQuery, PHONE_QUERY, TOUCH_QUERY } from './media';

/**
 * Aramalı uzun listelerin [overlayOptions] değeri. Dokunmatik ekranda liste alanın altında değil, klavyenin üstünde kalan yerde
 * pencere olarak açılır: telefonda alttan, tablette ortada. Bileşenin alan tanımında çağrılmalı.
 */
export function searchListOverlay(): Signal<OverlayOptions> {
  const isPhone = mediaQuery(PHONE_QUERY);
  return computed(() => ({ responsive: { media: TOUCH_QUERY, direction: isPhone() ? 'bottom' : 'center' } }));
}
