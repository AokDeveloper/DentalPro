import { Component, ElementRef, NgZone, OnDestroy } from '@angular/core';

/**
 * Giriş yapılmış ekranların iskeleti: üstte mürekkep renkli bar (masaüstü ve iPad'de menü de burada),
 * ortada sayfa, telefonda altta dört düğmeli menü.
 */
@Component({
    selector: 'app-layout',
    templateUrl: './app.layout.component.html'
})
export class AppLayoutComponent implements OnDestroy {

    private lastScroll = 0;

    constructor(private host: ElementRef<HTMLElement>, zone: NgZone) {
        zone.runOutsideAngular(() => window.addEventListener('scroll', this.onScroll, { passive: true }));
    }

    ngOnDestroy() {
        window.removeEventListener('scroll', this.onScroll);
    }

    /** Telefonda aşağı kaydırırken ekleme düğmesi listeyi örtmesin diye simgesine küçülür (.ol-fab) */
    private onScroll = () => {
        const position = Math.max(0, window.scrollY);
        if (Math.abs(position - this.lastScroll) < 8) return; // parmağın titremesi sayılmaz
        this.host.nativeElement.classList.toggle('ol-scrolled-down', position > this.lastScroll);
        this.lastScroll = position;
    };
}
