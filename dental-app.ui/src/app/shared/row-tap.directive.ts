import { Directive, ElementRef, EventEmitter, Output, inject } from '@angular/core';

import { TOUCH_QUERY } from '../core/utils/media';

/** Dokunmatik ekranda tablo satırının neresine dokunulursa dokunulsun haber verir; satırdaki düğmeler kendi işini yapar */
@Directive({ selector: '[olRowTap]', standalone: true })
export class RowTapDirective {
  @Output() olRowTap = new EventEmitter<void>();

  constructor() {
    if (!window.matchMedia(TOUCH_QUERY).matches) return; // farede satırdaki yazı seçilebilsin
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener('click', e => {
      if (!(e.target as Element).closest('button, a')) this.olRowTap.emit();
    });
  }
}
