import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TabViewModule } from 'primeng/tabview';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TooltipModule } from 'primeng/tooltip';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { AppointmentService } from '../services/appointment.service';
import { APPOINTMENT_STATUS_LABELS, Appointment, AppointmentStatus } from '../../../core/models/appointment';
import { getErrorMessage } from '../../../core/utils/http-error';
import { atTime, endOfWeek, isSameDay, startOfWeek, toLocalIso, toTimeLabel } from '../../../core/utils/date-time';
import { DAY_END, WORKDAY_SLOTS, appointmentRange, blocksTime, coversMoment } from '../../../core/utils/appointment-slots';

type ClosingStatus = AppointmentStatus.Completed | AppointmentStatus.Cancelled | AppointmentStatus.NoShow;
type RescheduleSlot = { time: string, state: 'free' | 'booked' | 'past' | 'current' };

const TR_DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

@Component({
  selector: 'app-appointment-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, TableModule, ButtonModule, InputTextModule, TagModule, TabViewModule, DialogModule, DropdownModule, TooltipModule, InputTextareaModule, CalendarModule, ToastModule],
  providers: [MessageService],
  templateUrl: './appointment-list.component.html'
})
export class AppointmentListComponent implements OnInit {

  appointments: Appointment[] = [];
  todayAppointments: Appointment[] = [];
  weeklyAppointments: Appointment[] = [];
  loading = true;

  // Bu hafta sekmesi: sade (günlük liste) ya da detaylı (saat saat) görünüm
  isDetailedWeeklyView = false;
  compactWeeklyAgenda: { dayName: string, date: Date, appointments: Appointment[] }[] = [];
  detailedWeeklyAgenda: { dayName: string, date: Date, slots: { hourLabel: string, appointments: Appointment[] }[] }[] = [];

  // Bugün sekmesi: tablo ya da zaman çizelgesi
  isTodayTimelineView = false;
  todayTimeline: { timeLabel: string, appointments: Appointment[], isPast: boolean }[] = [];

  // Durum güncelleme penceresi
  statusDialogVisible = false;
  selectedAppointment: Appointment | null = null;
  newStatus: ClosingStatus = AppointmentStatus.Completed;
  appointmentNote = '';
  detailsDialogVisible = false;
  viewingAppointment: Appointment | null = null;

  statusOptions = Object.entries(APPOINTMENT_STATUS_LABELS).map(([value, label]) => ({ label, value: Number(value) as AppointmentStatus }));

  // Planlandı durumuna geri dönüş sunucuda desteklenmediği için seçim listesinde yok
  statusChoices = this.statusOptions.filter(s => s.value !== AppointmentStatus.Planned);

  // Saat değiştirme penceresi (randevuyu boş bir saate taşıma)
  rescheduleDialogVisible = false;
  reschedulingAppointment: Appointment | null = null;
  rescheduleDate: Date | null = null;
  rescheduleSlots: RescheduleSlot[] = [];
  rescheduleTime: string | null = null;
  rescheduleSaving = false;
  rescheduleError = '';
  today: Date = new Date();

  constructor(private appointmentService: AppointmentService, private messageService: MessageService) {}

  ngOnInit() {
    this.getAppointments();
  }

  getAppointments() {
    this.loading = true;
    this.appointmentService.getAll().subscribe({
      next: appointments => {
        this.appointments = appointments;
        this.processAppointments();
        this.loading = false;
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Randevular yüklenemedi.' });
        this.loading = false;
      }
    });
  }

  processAppointments() {
    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);

    this.todayAppointments = this.appointments.filter(app => isSameDay(new Date(app.date), now));
    this.weeklyAppointments = this.appointments.filter(app => {
      const appDate = new Date(app.date);
      return appDate >= weekStart && appDate <= weekEnd;
    });

    this.generateTodayTimeline();
    this.generateWeeklyAgenda(weekStart);
  }

  /** Mesai saatleri ve bu saatlerin dışında (ör. 08:00, 17:30) başlayan randevuların saatleri, sıralı */
  private daySlotLabels(dayAppointments: Appointment[]): string[] {
    const labels = new Set(WORKDAY_SLOTS);
    dayAppointments.forEach(app => labels.add(toTimeLabel(new Date(app.date))));
    return [...labels].sort();
  }

  /** Hafta içi günleri; hafta sonu gösterilmez */
  generateWeeklyAgenda(weekStart: Date) {
    this.compactWeeklyAgenda = [];
    this.detailedWeeklyAgenda = [];

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(weekStart);
      currentDate.setDate(weekStart.getDate() + i);
      if (currentDate.getDay() === 0 || currentDate.getDay() === 6) continue;

      const dailyApps = this.weeklyAppointments
        .filter(app => isSameDay(new Date(app.date), currentDate))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const dayName = TR_DAY_NAMES[currentDate.getDay()];
      this.compactWeeklyAgenda.push({ dayName, date: currentDate, appointments: dailyApps });
      this.detailedWeeklyAgenda.push({
        dayName,
        date: currentDate,
        // Uzun randevular kapladıkları her yarım saatte görünür
        slots: this.daySlotLabels(dailyApps).map(hourLabel => ({
          hourLabel,
          appointments: dailyApps.filter(app => coversMoment(app, atTime(currentDate, hourLabel)))
        }))
      });
    }
  }

  generateTodayTimeline() {
    const now = new Date();
    this.todayTimeline = this.daySlotLabels(this.todayAppointments).map(timeLabel => {
      const slotStart = atTime(now, timeLabel);
      return {
        timeLabel,
        appointments: this.todayAppointments.filter(app => coversMoment(app, slotStart)),
        isPast: slotStart <= now
      };
    });
  }

  /** Sadece planlanan randevuların saati değiştirilebilir (tamamlanan, iptal ve gelmedi geçmiş kayıttır) */
  canReschedule(app: Appointment): boolean {
    return (app.status ?? AppointmentStatus.Planned) === AppointmentStatus.Planned;
  }

  openRescheduleDialog(app: Appointment) {
    if (!this.canReschedule(app)) return;
    this.reschedulingAppointment = app;
    this.rescheduleTime = null;
    this.rescheduleError = '';
    this.today = new Date();

    // Takvim randevunun kendi gününde açılır (o gün geçmişte kaldıysa bugünde)
    const appDay = new Date(app.date);
    appDay.setHours(0, 0, 0, 0);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    this.rescheduleDate = appDay < todayStart ? todayStart : appDay;

    this.generateRescheduleSlots();
    this.rescheduleDialogVisible = true;
  }

  onRescheduleDateSelect(date: Date) {
    this.rescheduleDate = date;
    this.rescheduleTime = null;
    this.rescheduleError = '';
    this.generateRescheduleSlots();
  }

  /** Seçilen günün saatlerini, randevunun süresi boyunca boş olup olmamasına göre işaretler */
  generateRescheduleSlots() {
    this.rescheduleSlots = [];
    const app = this.reschedulingAppointment;
    if (!app || !this.rescheduleDate) return;

    const day = this.rescheduleDate;
    const now = new Date();
    const durationMs = appointmentRange(app).end - appointmentRange(app).start;
    const currentStart = new Date(app.date).getTime();
    const dayEnd = atTime(day, DAY_END).getTime();

    // Çakışma kontrolünde iptal edilenler ve randevunun kendisi sayılmaz
    const others = this.appointments
      .filter(a => a.id !== app.id && blocksTime(a))
      .map(a => appointmentRange(a));

    this.rescheduleSlots = WORKDAY_SLOTS.map(time => {
      const start = atTime(day, time);
      const startMs = start.getTime();
      const endMs = startMs + durationMs;

      let state: RescheduleSlot['state'];
      if (startMs === currentStart) state = 'current';
      else if (start <= now) state = 'past';
      else if (endMs > dayEnd || others.some(o => o.start < endMs && o.end > startMs)) state = 'booked';
      else state = 'free';
      return { time, state };
    });
  }

  selectRescheduleTime(slot: RescheduleSlot) {
    if (slot.state !== 'free') return;
    this.rescheduleTime = slot.time;
    this.rescheduleError = '';
  }

  saveReschedule() {
    const app = this.reschedulingAppointment;
    if (!app || !this.rescheduleDate || !this.rescheduleTime) return;

    const newDate = toLocalIso(atTime(this.rescheduleDate, this.rescheduleTime));

    this.rescheduleSaving = true;
    this.appointmentService.reschedule(app.id, newDate).subscribe({
      next: () => {
        // Randevu yeni saatine taşınır; eski saati listelerde artık boş görünür
        app.date = newDate;
        this.processAppointments();
        this.rescheduleSaving = false;
        this.rescheduleDialogVisible = false;
        const label = new Date(newDate).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', weekday: 'long' });
        this.messageService.add({ severity: 'success', summary: 'Randevu Taşındı', detail: `${app.patientName}: ${label} ${this.rescheduleTime}` });
      },
      error: err => {
        this.rescheduleError = getErrorMessage(err, 'Randevu saati değiştirilemedi.');
        this.rescheduleSaving = false;
        // Başka bir ekrandan alınmış olabilecek saatleri görmek için listeyi tazele
        this.appointmentService.getAll().subscribe({
          next: appointments => {
            this.appointments = appointments;
            this.processAppointments();
            const fresh = this.appointments.find(a => a.id === app.id);
            if (fresh) this.reschedulingAppointment = fresh;
            this.rescheduleTime = null;
            this.generateRescheduleSlots();
          }
        });
      }
    });
  }

  getCardColor(status: AppointmentStatus | undefined): string {
    switch (status ?? AppointmentStatus.Planned) {
      case AppointmentStatus.Completed: return 'border-green-500 bg-green-50 text-green-900';
      case AppointmentStatus.Cancelled: return 'border-red-500 bg-red-50 text-red-900';
      case AppointmentStatus.NoShow: return 'border-orange-500 bg-orange-50 text-orange-900';
      default: return 'border-blue-500 bg-blue-50 text-blue-900';
    }
  }

  openDetailsDialog(appointment: Appointment) {
    this.viewingAppointment = appointment;
    this.detailsDialogVisible = true;
  }

  openStatusDialog(appointment: Appointment) {
    this.selectedAppointment = appointment;
    const current = appointment.status ?? AppointmentStatus.Planned;
    this.newStatus = current === AppointmentStatus.Planned ? AppointmentStatus.Completed : current;
    this.appointmentNote = '';
    this.statusDialogVisible = true;
  }

  saveStatus() {
    const appointment = this.selectedAppointment;
    if (!appointment || !this.newStatus) return;

    this.appointmentService.changeStatus(this.newStatus, { id: appointment.id, completionNotes: this.appointmentNote }).subscribe({
      next: () => {
        appointment.status = this.newStatus;
        // Not sayfa yenilenmeden görünsün
        if (this.appointmentNote) appointment.completionNotes = this.appointmentNote;
        this.processAppointments();
        this.statusDialogVisible = false;
      },
      error: err => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: getErrorMessage(err, 'Durum güncellenirken hata oluştu.') });
      }
    });
  }

  getSeverity(status: AppointmentStatus | undefined): 'success' | 'info' | 'warning' | 'danger' {
    switch (status ?? AppointmentStatus.Planned) {
      case AppointmentStatus.Completed: return 'success';
      case AppointmentStatus.Cancelled: return 'danger';
      case AppointmentStatus.NoShow: return 'warning';
      default: return 'info';
    }
  }

  getStatusLabel(status: AppointmentStatus | undefined): string {
    return APPOINTMENT_STATUS_LABELS[status ?? AppointmentStatus.Planned] ?? APPOINTMENT_STATUS_LABELS[AppointmentStatus.Planned];
  }
}
