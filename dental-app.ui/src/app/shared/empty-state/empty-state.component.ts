import { Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';

/**
 * Liste boşken gösterilen alan: telin üstünde boş bir braket, ne olduğunu ve ne yapılabileceğini söyleyen metin.
 * İçine konan düğme (ör. "Randevu oluştur") metnin altında görünür.
 */
@Component({
  selector: 'ol-empty-state',
  standalone: true,
  imports: [NgIf],
  template: `
    <svg viewBox="0 0 160 40" width="160" height="40" aria-hidden="true" focusable="false">
      <line class="wire" x1="2" y1="20" x2="158" y2="20" />
      <rect class="bracket" x="66" y="6" width="28" height="28" rx="6" />
    </svg>
    <p class="title">{{ title }}</p>
    <p class="message" *ngIf="message">{{ message }}</p>
    <div class="action"><ng-content></ng-content></div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; align-items: center; gap: .5rem; padding: 2.5rem 1rem; text-align: center; }
    :host(.compact) { padding: 1.25rem 1rem; }
    svg { margin-bottom: .5rem; }
    .wire { stroke: var(--ol-wire); stroke-width: 3; stroke-linecap: round; }
    .bracket { fill: var(--ol-surface); stroke: var(--ol-bracket-border); stroke-width: 2; stroke-dasharray: 4 3; }
    p { margin: 0; max-width: 34ch; line-height: 1.45; }
    .title { font-size: 1.15rem; font-weight: 650; color: var(--ol-text); }
    .message { color: var(--ol-text-secondary); }
    .action { margin-top: .5rem; }
    .action:empty { display: none; }
  `],
  host: { '[class.compact]': 'compact' }
})
export class EmptyStateComponent {
  @Input({ required: true }) title!: string;
  @Input() message?: string | null;
  /** Tablo içinde daha az boşlukla */
  @Input() compact = false;
}
