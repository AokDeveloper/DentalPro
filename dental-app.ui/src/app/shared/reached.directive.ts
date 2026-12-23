import { Directive, ElementRef, EventEmitter, OnDestroy, Output, inject } from '@angular/core';

/** Öğe ekrana yaklaşınca haber verir; uzun listelerde "Daha fazla göster" düğmesine gelinmeden devamı yüklenir */
@Directive({ selector: '[olReached]', standalone: true })
export class ReachedDirective implements OnDestroy {
  @Output() olReached = new EventEmitter<void>();

  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private observer = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    this.olReached.emit();
    this.observe(); // hızlı kaydırmada gelenler ekranı doldurmazsa bir daha haber versin
  }, { rootMargin: '600px' });

  constructor() {
    this.observe();
  }

  private observe() {
    this.observer.unobserve(this.element);
    this.observer.observe(this.element);
  }

  ngOnDestroy() {
    this.observer.disconnect();
  }
}
