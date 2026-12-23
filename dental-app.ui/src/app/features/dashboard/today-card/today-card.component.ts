import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

import { Appointment, AppointmentStatus } from '../../../core/models/appointment';
import { appointmentRange } from '../../../core/utils/appointment-slots';
import { isSameDay } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { onReturn } from '../../../core/utils/resume';
import { AppointmentService } from '../../appointments/services/appointment.service';
import { DayWireComponent } from '../../appointments/day-wire/day-wire.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';

/** Ana sayfadaki "Bugün" kartı: günün teli, sıradaki randevu ve ardından gelenler */
@Component({
  selector: 'app-today-card',
  standalone: true,
  imports: [CommonModule, RouterModule, DayWireComponent, EmptyStateComponent, LoadErrorComponent, StatusBadgeComponent],
  templateUrl: './today-card.component.html',
  styleUrl: './today-card.component.scss',
  host: { class: 'ol-panel', role: 'region', 'aria-labelledby': 'dash-today' }
})
export class TodayCardComponent implements OnInit, OnDestroy {

  now = new Date();
  private clock?: ReturnType<typeof setInterval>;

  today: Appointment[] = [];
  next: Appointment | null = null;
  later: Appointment[] = [];
  appointmentsLoading = true;
  error = false;

  readonly isPhone = mediaQuery(PHONE_QUERY);

  constructor(private appointmentService: AppointmentService, private router: Router) {
    onReturn(() => { this.now = new Date(); this.load(true); });
  }

  ngOnInit() {
    this.load();
    // Sıradaki randevu ve şu an çizgisi dakikada bir güncellenir
    this.clock = setInterval(() => { this.now = new Date(); this.pickNext(); }, 60000);
  }

  ngOnDestroy() {
    if (this.clock) clearInterval(this.clock);
  }

  /** quiet: kart yerinde dururken arkada yenilenir, yenilenemezse eskisi kalır */
  load(quiet = false) {
    quiet &&= !this.error && !this.appointmentsLoading;
    this.appointmentsLoading = !quiet;
    this.error = false;
    this.appointmentService.getAll().subscribe({
      next: appointments => {
        this.today = appointments.filter(a => isSameDay(new Date(a.date), this.now)).sort((a, b) => a.date.localeCompare(b.date));
        this.pickNext();
        this.appointmentsLoading = false;
      },
      error: () => { this.error = !quiet; this.appointmentsLoading = false; }
    });
  }

  /** Sıradaki: şu an süren ya da henüz başlamamış ilk planlı randevu; ardından gelen planlılar "sonra" listesinde */
  private pickNext() {
    const nowMs = this.now.getTime();
    const upcoming = this.today.filter(a => (a.status ?? AppointmentStatus.Planned) === AppointmentStatus.Planned && appointmentRange(a).end > nowMs);
    this.next = upcoming[0] ?? null;
    this.later = upcoming.slice(1);
  }

  /** Sonraki randevulardan kaçı yazılır; geniş ekranda liste sıradaki randevunun yanında en çok dört satır tutar */
  get laterLimit(): number {
    return !this.isPhone() && this.later.length > 4 ? 3 : 4;
  }

  /** "8 dakika sonra", "1 saat 20 dakika sonra" ya da "Şu an sürüyor" */
  startsIn(app: Appointment): string {
    const minutes = Math.round((appointmentRange(app).start - this.now.getTime()) / 60000);
    if (minutes <= 0) return 'Şu an sürüyor';
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return [h ? `${h} saat` : '', m ? `${m} dakika` : '', 'sonra'].filter(Boolean).join(' ');
  }

  get finishedCount(): number {
    return this.today.filter(a => a.status === AppointmentStatus.Completed).length;
  }

  /** Randevular ekranı bugün görünümünde açılsın */
  openToday() {
    sessionStorage.setItem('appointmentsView', 'today');
  }

  goToAppointments() {
    this.openToday();
    this.router.navigate(['/appointments']);
  }
}
