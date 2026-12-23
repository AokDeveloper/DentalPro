import { Directive, ElementRef, EventEmitter, HostBinding, NgZone, Output, inject } from '@angular/core';

/** Parmakla yana kaydırma: sola kaydırınca 1 (sonraki), sağa kaydırınca -1 (önceki) verir. Dikey kaydırma sayfada kalır. */
@Directive({ selector: '[olSwipe]', standalone: true })
export class SwipeDirective {
  @Output() olSwipe = new EventEmitter<number>();
  @HostBinding('style.touch-action') readonly touchAction = 'pan-y pinch-zoom';

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const zone = inject(NgZone);
    let start: PointerEvent | null = null;
    let moving = false;

    zone.runOutsideAngular(() => {
      element.addEventListener('pointerdown', e => { start = e.pointerType === 'mouse' ? null : e; moving = false; });
      // Basılı tutup sürüklemek (planlayıcıda kaydı taşımak) yana kaydırma sayılmaz
      element.addEventListener('pointermove', e => {
        if (!start || moving || Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 10) return;
        moving = true;
        if (e.timeStamp - start.timeStamp > 400) start = null;
      });
      element.addEventListener('pointercancel', () => start = null);
      element.addEventListener('pointerup', e => {
        if (!start) return;
        const dx = e.clientX - start.clientX;
        const dy = e.clientY - start.clientY;
        start = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) zone.run(() => this.olSwipe.emit(dx < 0 ? 1 : -1));
      });
    });
  }
}
