import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, fromEvent, merge } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

const retryAll$ = new Subject<void>();

/**
 * Bilgi yüklenemediğinde "kayıt yok" yerine gösterilir: ne yüklenemedi ve "Tekrar dene".
 * Ekranda birden çok bölüm yüklenemediyse birine basmak hepsini dener; internet geri gelince kendiliğinden denenir.
 */
@Component({
  selector: 'ol-load-error',
  standalone: true,
  imports: [NgIf, ButtonModule, EmptyStateComponent],
  template: `
    <ng-container *ngIf="look !== 'page'; else wholePage">
      <i *ngIf="look === 'banner'" class="pi pi-exclamation-circle mr-2" aria-hidden="true"></i>{{ text }}.
      <button type="button" class="link" (click)="retryAll()">Tekrar dene</button>
    </ng-container>
    <ng-template #wholePage>
      <ol-empty-state [title]="text" message="İnternet bağlantınızı kontrol edip tekrar deneyin.">
        <button pButton type="button" icon="pi pi-refresh" label="Tekrar dene" (click)="retryAll()"></button>
      </ol-empty-state>
    </ng-template>
  `,
  styles: [`
    :host { display: block; color: var(--ol-text-secondary); text-wrap: balance; }
    :host(.ol-inline-error) { margin-bottom: 1rem; color: var(--ol-status-cancelled-text); }
    .link { margin: -.5rem 0; padding: .5rem 0; border: 0; background: none; color: var(--ol-primary); font: inherit; font-weight: 600; cursor: pointer; }
    :host(.ol-inline-error) .link { color: inherit; text-decoration: underline; }
  `],
  host: { role: 'alert', '[class.ol-panel]': "look === 'page'", '[class.ol-inline-error]': "look === 'banner'" }
})
export class LoadErrorComponent {
  /** Ne yüklenemedi, sonunda nokta olmadan: "Hasta listesi yüklenemedi" */
  @Input({ required: true }) text!: string;
  /** Kart ve liste içinde tek satır; sayfanın bir bölümü için üstte şerit; sayfanın tamamı için boş liste alanı */
  @Input() look: 'line' | 'banner' | 'page' = 'line';
  @Output() retry = new EventEmitter<void>();

  constructor() {
    merge(retryAll$, fromEvent(window, 'online')).pipe(takeUntilDestroyed()).subscribe(() => this.retry.emit());
  }

  retryAll() {
    retryAll$.next();
  }
}
