import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';

import { AppointmentService } from '../services/appointment.service';
import { Appointment, AppointmentMessageType } from '../../../core/models/appointment';
import { messageOpenedAt, whatsAppLink } from '../../../core/utils/appointment-messages';
import { OPENS_DESKTOP_APP } from '../../../core/utils/phone';
import { toLocalIso } from '../../../core/utils/date-time';
import { getErrorMessage } from '../../../core/utils/http-error';

/**
 * Bir randevunun tek bir mesajı için düğme. Dokununca WhatsApp hazır metinle açılır ve mesaj "açıldı" diye işaretlenir.
 * Uygulama Gönder'e basılıp basılmadığını göremez; vazgeçilirse işaret buradan geri alınır.
 * Telefon yazılmamışsa ya da cep numarası değilse düğme yerine uyarı ve hastayı düzenleme bağlantısı çıkar.
 */
@Component({
  selector: 'app-whatsapp-action',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule],
  template: `
    <ng-container *ngIf="openedAt; else notOpened">
      <span class="done"><i class="pi pi-check" aria-hidden="true"></i> WhatsApp açıldı</span>
      <span class="line">
        <span class="date" *ngIf="showDate">{{ openedAt | date:'d MMMM, HH:mm':undefined:'tr' }}</span>
        <button type="button" [disabled]="saving" (click)="mark(false)" [attr.aria-label]="appointment.patientName + ': WhatsApp açıldı işaretini geri al'">Geri al</button>
      </span>
    </ng-container>
    <ng-template #notOpened>
      <a *ngIf="link; else notMobile" pButton icon="pi pi-whatsapp" [label]="label" [class.p-button-outlined]="!primary" [class.p-button-sm]="!primary"
         [href]="link" [attr.target]="target" rel="noopener noreferrer" [attr.aria-label]="appointment.patientName + ': ' + label" (click)="onOpen()"></a>
    </ng-template>
    <ng-template #notMobile>
      <a *ngIf="primary; else fixLink" pButton class="ol-btn-ink" icon="pi pi-pencil" [label]="fixLabel" [routerLink]="['/patients/edit', appointment.patientId]"></a>
      <ng-template #fixLink>
        <span class="warn">{{ appointment.phoneNumber ? 'Cep numarası değil' : 'Telefon yok' }}</span>
        <a class="link" [routerLink]="['/patients/edit', appointment.patientId]">{{ fixLabel }}</a>
      </ng-template>
    </ng-template>
  `,
  styleUrl: './whatsapp-action.component.scss'
})
export class WhatsAppActionComponent {

  @Input({ required: true }) appointment!: Appointment;
  @Input({ required: true }) type!: AppointmentMessageType;
  @Input({ required: true }) label!: string;
  /** Pencerenin asıl düğmesi dolu, listelerdeki çerçeveli ve küçük */
  @Input() primary = false;
  /** WhatsApp'ın ne zaman açıldığı da yazılsın (randevu kartında) */
  @Input() showDate = false;

  /** Uygulama adresi yeni sekmede açılırsa geride boş sekme kalır */
  readonly target = OPENS_DESKTOP_APP ? null : '_blank';

  saving = false;

  constructor(private appointmentService: AppointmentService, private messageService: MessageService) {}

  get openedAt(): string | null {
    return messageOpenedAt(this.appointment, this.type);
  }

  get link(): string | null {
    return whatsAppLink(this.appointment, this.type);
  }

  get fixLabel(): string {
    return this.appointment.phoneNumber ? 'Numarayı düzelt' : 'Numara ekle';
  }

  /** Bağlantıyı tarayıcı açar. İşaret bir sonraki turda konur: düğme, tarayıcı bağlantıyı açmadan ekrandan kalkmasın. */
  onOpen() {
    setTimeout(() => this.mark(true));
  }

  mark(opened: boolean) {
    if (this.saving) return;
    const { appointment, type } = this;
    const field = type === AppointmentMessageType.Reminder ? 'reminderOpenedAt' : 'firstMessageOpenedAt';
    const previous = appointment[field];

    // Kullanıcı o sırada WhatsApp'a geçtiği için cevap beklenmeden işaretlenir, kaydedilemezse geri alınır
    appointment[field] = opened ? toLocalIso(new Date()) : null;
    this.saving = true;
    this.appointmentService.markMessage(appointment.id, type, opened).subscribe({
      next: () => { this.saving = false; },
      error: err => {
        appointment[field] = previous;
        this.saving = false;
        this.messageService.add({
          severity: 'error', summary: 'İşaret kaydedilemedi', life: 6000,
          detail: getErrorMessage(err, `${appointment.patientName} için mesaj durumu güncellenemedi, tekrar deneyin.`)
        });
      }
    });
  }
}
