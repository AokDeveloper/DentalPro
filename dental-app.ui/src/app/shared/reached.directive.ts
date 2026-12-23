import { Directive, ElementRef, EventEmitter, OnDestroy, Output, inject } from '@angular/core';

/** Öğe ekrana yaklaşınca haber verir; uzun listelerde "Daha fazla göster" düğmesine gelinmeden devamı yüklenir */
@Directive({ selector: '[olReached]', standalone: true })
export class ReachedDirective implements OnDestroy {
  @Output() olReached = new EventEmitter<void>();

  private observer = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) this.olReached.emit();
  }, { rootMargin: '600px' });

  constructor() {
    this.observer.observe(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
  }

  ngOnDestroy() {
    this.observer.disconnect();
  }
}
