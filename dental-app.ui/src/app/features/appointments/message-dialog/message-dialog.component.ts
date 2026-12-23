import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

import { Appointment, AppointmentMessageType } from '../../../core/models/appointment';
import { messageOpenedAt, messageText } from '../../../core/utils/appointment-messages';
import { toWhatsAppNumber } from '../../../core/utils/phone';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { WhatsAppActionComponent } from '../whatsapp-action/whatsapp-action.component';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';

/**
 * Randevu kaydedilince ya da saati değişince açılan pencere: hastaya gidecek ilk mesajı gösterir ve WhatsApp'ı açar.
 * "Sonra" denirse hasta ana sayfadaki "İlk mesajı bekleyenler" listesinde kalır.
 */
@Component({
  selector: 'app-message-dialog',
  standalone: true,
  imports: [CommonModule, ButtonModule, SHEET_DIALOG, StatusBadgeComponent, WhatsAppActionComponent],
  templateUrl: './message-dialog.component.html',
  styleUrl: './message-dialog.component.scss'
})
export class MessageDialogComponent {

  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Input() appointment: Appointment | null = null;
  /** Pencere başlığı, ör. "Randevu kaydedildi" */
  @Input({ required: true }) header!: string;

  readonly type = AppointmentMessageType.First;

  get text(): string {
    return messageText(this.appointment!, this.type);
  }

  get hasMobile(): boolean {
    return !!toWhatsAppNumber(this.appointment!.phoneNumber);
  }

  get opened(): boolean {
    return !!messageOpenedAt(this.appointment!, this.type);
  }

  get hint(): string {
    const list = 'ana sayfadaki “İlk mesajı bekleyenler” listesinde';
    if (this.opened) return `WhatsApp'ta Gönder'e basmadıysanız işareti geri alın, hasta ${list} beklemeye devam etsin.`;
    if (!this.hasMobile) return `Numara düzeltilene kadar hasta ${list} kalır.`;
    return `WhatsApp bu metinle açılır, Gönder'e siz basarsınız. Şimdi göndermezseniz hasta ${list} kalır.`;
  }
}
