import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { APPOINTMENT_STATUS_LABELS, Appointment, AppointmentStatus } from '../../../core/models/appointment';
import { appointmentRange } from '../../../core/utils/appointment-slots';
import { atTime, toTimeLabel } from '../../../core/utils/date-time';

interface WireBlock {
  app: Appointment;
  left: number;
  width: number;
  status: string;
  label: string;
}

const STATUS_CLASS: Record<AppointmentStatus, string> = {
  [AppointmentStatus.Planned]: 'planned',
  [AppointmentStatus.Completed]: 'completed',
  [AppointmentStatus.Cancelled]: 'cancelled',
  [AppointmentStatus.NoShow]: 'noshow'
};

/**
 * Günün teli: mesai saatleri yatay bir ark teli, her randevu süresi kadar genişlikte bir braket.
 * Braketin halkası durum rengindedir; şu an mürekkep renkli bir çizgiyle gösterilir.
 * Bir brakete basınca o randevu seçilir (pick).
 */
@Component({
  selector: 'app-day-wire',
  standalone: true,
  imports: [NgFor, NgIf],
  template: `
    <div class="legend" [class.empty]="!appointments.length" aria-hidden="true">
      <span class="completed"><i></i>Tamamlandı</span>
      <span class="planned"><i></i>Planlandı</span>
      <span class="noshow"><i></i>Gelmedi</span>
      <span class="cancelled"><i></i>İptal</span>
    </div>
    <div class="track" role="group" [attr.aria-label]="'Günün akışı, ' + startLabel + ' ile ' + endLabel + ' arası'">
      <div class="wire"></div>
      <button *ngFor="let b of blocks" type="button" class="bracket" [class]="b.status" [class.active]="b.app.id === selectedId"
              [style.left.%]="b.left" [style.width.%]="b.width" [attr.aria-label]="b.label" [title]="b.label" (click)="pick.emit(b.app)">
        <span class="ring"></span>
      </button>
      <div class="now" *ngIf="nowLeft !== null" [style.left.%]="nowLeft" aria-hidden="true"><span>{{ nowLabel }}</span></div>
      <span class="tick" *ngFor="let t of ticks" [style.left.%]="t.left" aria-hidden="true">{{ t.label }}</span>
    </div>
  `,
  styleUrl: './day-wire.component.scss'
})
export class DayWireComponent implements OnChanges {
  @Input() appointments: Appointment[] = [];
  @Input() now = new Date();
  @Input() selectedId: string | null = null;
  @Output() pick = new EventEmitter<Appointment>();

  blocks: WireBlock[] = [];
  ticks: { left: number; label: string }[] = [];
  nowLeft: number | null = null;
  nowLabel = '';
  startLabel = '';
  endLabel = '';

  ngOnChanges() {
    const day = this.now;
    // Mesai 08:30 – 17:00; bu saatlerin dışındaki randevular varsa tel uzar
    let start = atTime(day, '08:30').getTime();
    let end = atTime(day, '17:00').getTime();
    const ranges = this.appointments.map(a => ({ app: a, ...appointmentRange(a) }));
    ranges.forEach(r => { start = Math.min(start, r.start); end = Math.max(end, r.end); });
    const span = end - start;
    const pct = (t: number) => ((t - start) / span) * 100;

    // İptal edilenler önce çizilir ve altta kalır; aynı saate yeni randevu verilmişse o görünür
    const cancelled = (a: Appointment) => Number(a.status === AppointmentStatus.Cancelled);
    this.blocks = ranges
      .sort((a, b) => cancelled(b.app) - cancelled(a.app) || a.start - b.start)
      .map(r => {
        const status = r.app.status ?? AppointmentStatus.Planned;
        return {
          app: r.app,
          left: pct(r.start),
          width: pct(r.end) - pct(r.start),
          status: STATUS_CLASS[status],
          label: `${toTimeLabel(new Date(r.start))} ${r.app.patientName}, ${APPOINTMENT_STATUS_LABELS[status]}`
        };
      });

    this.ticks = [];
    const firstHour = new Date(start);
    firstHour.setMinutes(firstHour.getMinutes() > 0 ? 60 : 0, 0, 0);
    for (let t = firstHour.getTime(); t <= end; t += 3600000) {
      this.ticks.push({ left: pct(t), label: toTimeLabel(new Date(t)) });
    }

    const nowMs = this.now.getTime();
    this.nowLeft = nowMs >= start && nowMs <= end ? pct(nowMs) : null;
    this.nowLabel = toTimeLabel(this.now);
    this.startLabel = toTimeLabel(new Date(start));
    this.endLabel = toTimeLabel(new Date(end));
  }
}
