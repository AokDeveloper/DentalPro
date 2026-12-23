import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment';
import { toLocalDate } from '../../../core/utils/date-time';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';

/** Bir gündeki satır: randevu ya da (istenirse) randevu verilebilecek boş yarım saat */
export type WeekEntry = { kind: 'appt'; time: string; app: Appointment } | { kind: 'free'; time: string };
export interface WeekDay {
  date: Date;
  isToday: boolean;
  isPast: boolean;
  count: number;
  entries: WeekEntry[];
  /** Randevu verilebilecek boş yarım saatler, ör. "10:30" */
  free: string[];
  /** Mesainin dolu kısmı, 0 ile 1 arası */
  load: number;
}

/**
 * Haftanın iş günleri: geniş ekranda beş sütun, daha darda alt alta.
 * Randevuya basınca kartı açılır (open); boş saate basınca o saatle yeni randevu formu açılır.
 */
@Component({
  selector: 'app-week-board',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, RouterLink, StatusBadgeComponent],
  templateUrl: './week-board.component.html',
  styleUrl: './week-board.component.scss'
})
export class WeekBoardComponent {
  @Input() days: WeekDay[] = [];
  @Output() open = new EventEmitter<Appointment>();

  readonly Status = AppointmentStatus;

  dateParam(date: Date): string {
    return toLocalDate(date);
  }
}
