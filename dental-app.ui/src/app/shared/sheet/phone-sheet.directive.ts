import { Directive, Input, NgZone, OnChanges, OnDestroy, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Dialog, DialogModule } from 'primeng/dialog';

import { BackButtonService } from '../../core/utils/back-button';
import { mediaQuery, PHONE_QUERY } from '../../core/utils/media';

const CALM = window.matchMedia('(prefers-reduced-motion: reduce)');
const SLIDE = 'cubic-bezier(.32, .72, 0, 1)';

/**
 * Her p-dialog'a kendiliğinden eklenir. Telefonda pencere ekranın altından açılan bir panel olur ve başlığından
 * aşağı çekilince kapanır (görünümü: src/styles/_primeng.scss). Telefon ve tablette geri tuşu da pencereyi kapatır.
 */
@Directive({ selector: 'p-dialog', standalone: true })
export class PhoneSheetDirective implements OnChanges, OnDestroy {
  /** p-dialog'un kendi girdisi; açılıp kapandığı buradan izlenir */
  @Input() visible = false;

  private dialog = inject(Dialog);
  private back = inject(BackButtonService);
  private zone = inject(NgZone);
  private isPhone = mediaQuery(PHONE_QUERY);
  private closed?: () => void;

  constructor() {
    this.dialog.onShow.pipe(takeUntilDestroyed()).subscribe(() => this.listenForDrag());
  }

  ngOnChanges() {
    this.closed?.();
    this.closed = undefined;
    if (!this.visible) return;

    this.dialog.position = this.isPhone() ? 'bottom' : 'center';
    this.dialog.transitionOptions = !this.isPhone() ? '150ms cubic-bezier(0, 0, .2, 1)' : CALM.matches ? '1ms' : `260ms ${SLIDE}`;
    this.closed = this.back.opened(() => this.close());
  }

  ngOnDestroy() {
    this.closed?.();
  }

  private close() {
    this.dialog.visibleChange.emit(false);
  }

  private listenForDrag() {
    const sheet = this.dialog.container;
    const header = sheet?.querySelector<HTMLElement>('.p-dialog-header');
    if (!sheet || !header || !this.isPhone()) return;

    const onButton = (e: Event) => !!(e.target as Element).closest('button');
    // Tarayıcı çekmeyi kendi kaydırması saymasın; yoksa hızlı kapatmanın ardından gelen ilk dokunmayı yutuyor
    header.addEventListener('touchstart', e => { if (!onButton(e)) e.preventDefault(); }, { passive: false });

    this.zone.runOutsideAngular(() => header.addEventListener('pointerdown', start => {
      if (onButton(start)) return;
      let offset = 0;
      let speed = 0;
      let last = start;
      const move = (e: PointerEvent) => {
        speed = (e.clientY - last.clientY) / Math.max(1, e.timeStamp - last.timeStamp);
        last = e;
        offset = Math.max(0, e.clientY - start.clientY);
        sheet.style.transform = `translateY(${offset}px)`;
      };
      const drop = () => {
        header.removeEventListener('pointermove', move);
        header.removeEventListener('pointerup', drop);
        header.removeEventListener('pointercancel', drop);
        // Üçte birden çok çekildiyse ya da hızla aşağı itildiyse kapanır
        if (offset > sheet.offsetHeight / 3 || (offset > 24 && speed > 0.5)) this.zone.run(() => this.close());
        if (!this.visible) return;
        sheet.style.transform = '';
        if (!CALM.matches) sheet.animate([{ transform: `translateY(${offset}px)` }, { transform: 'none' }], { duration: 200, easing: SLIDE });
      };
      header.setPointerCapture(start.pointerId);
      header.addEventListener('pointermove', move);
      header.addEventListener('pointerup', drop);
      header.addEventListener('pointercancel', drop);
    }));
  }
}

/** Ekranlar DialogModule yerine bunu içe aktarır */
export const SHEET_DIALOG = [DialogModule, PhoneSheetDirective];
