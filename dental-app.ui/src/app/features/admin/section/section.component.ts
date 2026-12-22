import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputSwitchModule } from 'primeng/inputswitch';

import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';

/**
 * Yönetici Paneli bölümlerinin ortak çerçevesi: başlık, ekleme düğmesi, yükleme durumu ve "Pasif olanları göster" anahtarı.
 * Listenin kendisi içine yazılır.
 */
@Component({
  selector: 'app-admin-section',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, InputSwitchModule, LoadErrorComponent],
  template: `
    <div class="head">
      <div>
        <h2 id="admin-section">{{ heading }}</h2>
        <p class="ol-hint">{{ hint }}</p>
      </div>
      <button *ngIf="canAdd" pButton type="button" icon="pi pi-plus" [label]="addLabel" (click)="add.emit()"></button>
    </div>

    <ol-load-error *ngIf="loadError" [look]="loaded ? 'banner' : 'page'" [text]="heading + ' yüklenemedi'" (retry)="retry.emit()"></ol-load-error>
    <div *ngIf="!loaded && !loadError" class="ol-muted p-3"><i class="pi pi-spin pi-spinner mr-2" aria-hidden="true"></i>Yükleniyor</div>

    <div class="ol-switch mb-2" *ngIf="passiveCount">
      <p-inputSwitch inputId="showPassive" [ngModel]="showPassive" (ngModelChange)="showPassiveChange.emit($event)"></p-inputSwitch>
      <label for="showPassive">Pasif olanları göster ({{ passiveCount }})</label>
    </div>

    <ng-content></ng-content>
  `,
  styles: [`
    :host { display: block; }
    .head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: .75rem 1rem; margin-bottom: 1rem; }
    h2, p { margin: 0; }
    h2 { font-size: 1.3rem; font-weight: 650; }
  `],
  host: { role: 'region', 'aria-labelledby': 'admin-section' }
})
export class AdminSectionComponent {
  /** Bölümün adı, ör. "Danışman hocalar" */
  @Input({ required: true }) heading!: string;
  @Input({ required: true }) hint!: string;
  @Input({ required: true }) addLabel!: string;
  /** Liste boşken ekleme düğmesi boş liste alanında durur */
  @Input() canAdd = false;
  @Input() loaded = false;
  @Input() loadError = false;
  @Input() passiveCount = 0;
  @Input() showPassive = false;
  @Output() showPassiveChange = new EventEmitter<boolean>();
  @Output() add = new EventEmitter<void>();
  @Output() retry = new EventEmitter<void>();
}
