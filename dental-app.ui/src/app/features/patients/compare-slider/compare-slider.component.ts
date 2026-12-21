import { Component, HostBinding, Input, OnChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';

/**
 * Kaydırmalı karşılaştırma: "sonra" fotoğrafının üstünde "önce" fotoğrafı soldan açılır.
 * Çizgi sürüklenerek ya da klavyeyle (ok tuşları) taşınır.
 * Alan, "sonra" fotoğrafının en-boy oranını alır; böylece boş siyah şeritler kalmaz.
 */
@Component({
  selector: 'app-compare-slider',
  standalone: true,
  imports: [FormsModule],
  template: `
    <img [src]="afterUrl" [alt]="afterLabel" (load)="fit($event)" />
    <img [src]="beforeUrl" [alt]="beforeLabel" [style.clip-path]="'inset(0 ' + (100 - value) + '% 0 0)'" />
    <div class="ol-slider-line" [style.left.%]="value" aria-hidden="true"><span><i class="pi pi-arrows-h"></i></span></div>
    <input type="range" min="0" max="100" [(ngModel)]="value" aria-label="Önce ve sonra arasındaki çizgi" />
    <span class="ol-tag">{{ beforeLabel }}</span>
    <span class="ol-tag ol-tag-right">{{ afterLabel }}</span>
  `,
  styleUrl: './compare-slider.component.scss'
})
export class CompareSliderComponent implements OnChanges {
  @Input({ required: true }) beforeUrl!: string;
  @Input({ required: true }) afterUrl!: string;
  @Input() beforeLabel = 'Önce';
  @Input() afterLabel = 'Sonra';

  value = 50;

  @HostBinding('style.aspect-ratio') ratio = '4 / 3';

  fit(event: Event) {
    const img = event.target as HTMLImageElement;
    if (img.naturalWidth && img.naturalHeight) this.ratio = `${img.naturalWidth} / ${img.naturalHeight}`;
  }

  /** Başka fotoğraflar seçilince çizgi ortaya döner */
  ngOnChanges() {
    this.value = 50;
  }
}
