import { Component, Input, OnChanges } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { Menu, MenuModule } from 'primeng/menu';
import { TooltipModule } from 'primeng/tooltip';
import { mediaQuery, PHONE_QUERY } from '../../core/utils/media';
import { SHEET_DIALOG } from '../sheet/phone-sheet.directive';

export interface RowAction {
  label: string;
  icon: string;
  command: () => void;
  /** Silme gibi geri alınamayan işler kırmızı görünür */
  danger?: boolean;
  disabled?: boolean;
  /** false ise hiç gösterilmez */
  visible?: boolean;
}

// Telefonda ve iPad'de üzerine gelme olmadığı için ipucu balonları kapalı
const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/**
 * Tablo satırındaki işlemler: ilk birkaçı simge düğmesi olarak görünür, kalanlar "⋯" menüsüne girer.
 * Menüye tek bir işlem kalacaksa o da satırda gösterilir. Telefonda menü yerine alttan panel açılır.
 */
@Component({
  selector: 'ol-row-actions',
  standalone: true,
  imports: [NgFor, NgIf, ButtonModule, MenuModule, TooltipModule, SHEET_DIALOG],
  template: `
    <button *ngFor="let a of inlineActions" pButton type="button" [icon]="a.icon"
            class="p-button-text p-button-rounded" [class.p-button-danger]="a.danger" [class.p-button-secondary]="!a.danger"
            [disabled]="a.disabled" [attr.aria-label]="a.label"
            [pTooltip]="a.label" tooltipPosition="top" [tooltipDisabled]="touch" (click)="a.command()"></button>
    <ng-container *ngIf="menuItems.length">
      <button pButton type="button" icon="pi pi-ellipsis-h" class="p-button-text p-button-rounded p-button-secondary"
              [attr.aria-label]="(title ? title + ': ' : '') + 'işlemler'" aria-haspopup="menu" (click)="open($event, menu)"></button>
      <p-menu #menu [model]="menuItems" [popup]="true" appendTo="body"></p-menu>
      <p-dialog *ngIf="sheetUsed" [header]="title" [(visible)]="sheetOpen" [modal]="true" [dismissableMask]="true" [draggable]="false" [resizable]="false"
                appendTo="body">
        <button *ngFor="let item of menuItems" type="button" class="action" [class.danger]="item.styleClass" [disabled]="item.disabled"
                (click)="sheetOpen = false; item.command!({})"><i [class]="item.icon" aria-hidden="true"></i>{{ item.label }}</button>
      </p-dialog>
    </ng-container>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; gap: .125rem; white-space: nowrap; }
    .action {
      display: flex; align-items: center; gap: 1rem; width: 100%; min-height: 52px; margin: 0; padding: 0; border: 0; border-top: 1px solid var(--ol-line-soft);
      background: none; color: var(--ol-text); font: inherit; font-size: 1.07rem; font-weight: 600; text-align: left;
      &:first-child { border-top: 0; }
      &:disabled { opacity: .5; }
      .pi { width: 1.5rem; font-size: 1.2rem; text-align: center; color: var(--ol-text-secondary); }
      &.danger, &.danger .pi { color: var(--ol-status-cancelled-text); }
    }
  `]
})
export class RowActionsComponent implements OnChanges {
  @Input() actions: RowAction[] = [];
  /** Satırda doğrudan görünen işlem sayısı */
  @Input() inline = 2;
  /** Satırın kime ait olduğu, ör. hastanın adı; telefonda açılan panelin başlığı */
  @Input() title = '';

  readonly touch = TOUCH;
  readonly isPhone = mediaQuery(PHONE_QUERY);
  inlineActions: RowAction[] = [];
  menuItems: MenuItem[] = [];
  sheetOpen = false;
  /** Panel listedeki her satır için değil, ilk istendiğinde oluşturulur */
  sheetUsed = false;

  ngOnChanges() {
    const visible = (this.actions || []).filter(a => a.visible !== false);
    const inlineCount = visible.length <= this.inline + 1 ? visible.length : this.inline;
    this.inlineActions = visible.slice(0, inlineCount);
    this.menuItems = visible.slice(inlineCount).map(a => ({
      label: a.label,
      icon: a.icon,
      disabled: a.disabled,
      styleClass: a.danger ? 'ol-menu-danger' : undefined,
      command: () => a.command()
    }));
  }

  open(event: Event, menu: Menu) {
    if (this.isPhone()) this.sheetOpen = this.sheetUsed = true;
    else menu.toggle(event);
  }
}
