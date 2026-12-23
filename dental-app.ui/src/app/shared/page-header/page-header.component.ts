import { Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';

/**
 * Ekranın başlığı, kısa açıklaması ve sağdaki düğmeleri. Telefonda başlık üst barda, logonun yerinde durur (styles/_shell.scss).
 * <ol-page-header title="Hastalar" subtitle="128 kayıtlı hasta">
 *   <button actions pButton label="Yeni hasta"></button>
 * </ol-page-header>
 */
@Component({
  selector: 'ol-page-header',
  standalone: true,
  imports: [NgIf],
  template: `
    <div class="text">
      <h1>{{ title }}</h1>
      <p *ngIf="subtitle">{{ subtitle }}</p>
    </div>
    <div class="actions"><ng-content select="[actions]"></ng-content></div>
  `,
  styles: [`
    :host { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: .75rem 1rem; margin-bottom: 1.25rem; }
    .text { min-width: 0; }
    h1 { margin: 0; font-size: 1.75rem; line-height: 1.15; font-weight: 700; }
    p { margin: .25rem 0 0; color: var(--ol-text-secondary); font-size: 1rem; line-height: 1.4; }
    .actions { display: flex; flex-wrap: wrap; gap: .5rem; }
    .actions:empty { display: none; }
    @media (max-width: 767.98px) {
      :host { margin-bottom: 1rem; }
      h1 { font-size: 1.5rem; }
      .actions { width: 100%; }
      :host ::ng-deep .actions > * { flex: 1 1 auto; }
    }
  `],
  host: { '[class.ol-bar-title]': 'inBar' }
})
export class PageHeaderComponent {
  @Input({ required: true }) title!: string;
  @Input() subtitle?: string | null;
  /** Telefonda başlık üst bara taşınır; ana sayfada logo kaldığı için selamlama sayfanın içinde durur */
  @Input() inBar = true;
}
