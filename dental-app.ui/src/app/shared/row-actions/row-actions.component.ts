import { Component, Input, OnChanges } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { TooltipModule } from 'primeng/tooltip';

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
 * Menüye tek bir işlem kalacaksa o da satırda gösterilir.
 */
@Component({
  selector: 'ol-row-actions',
  standalone: true,
  imports: [NgFor, NgIf, ButtonModule, MenuModule, TooltipModule],
  template: `
    <button *ngFor="let a of inlineActions" pButton type="button" [icon]="a.icon"
            class="p-button-text p-button-rounded" [class.p-button-danger]="a.danger" [class.p-button-secondary]="!a.danger"
            [disabled]="a.disabled" [attr.aria-label]="a.label"
            [pTooltip]="a.label" tooltipPosition="top" [tooltipDisabled]="touch" (click)="a.command()"></button>
    <ng-container *ngIf="menuItems.length">
      <button pButton type="button" icon="pi pi-ellipsis-h" class="p-button-text p-button-rounded p-button-secondary"
              aria-label="Diğer işlemler" aria-haspopup="menu" (click)="menu.toggle($event)"></button>
      <p-menu #menu [model]="menuItems" [popup]="true" appendTo="body"></p-menu>
    </ng-container>
  `,
  styles: [`:host { display: inline-flex; align-items: center; gap: .125rem; white-space: nowrap; }`]
})
export class RowActionsComponent implements OnChanges {
  @Input() actions: RowAction[] = [];
  /** Satırda doğrudan görünen işlem sayısı */
  @Input() inline = 2;

  readonly touch = TOUCH;
  inlineActions: RowAction[] = [];
  menuItems: MenuItem[] = [];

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
}
