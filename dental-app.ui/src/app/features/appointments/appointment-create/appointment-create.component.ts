import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';

import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { ButtonModule } from 'primeng/button';
import { InputSwitchModule } from 'primeng/inputswitch';
import { MessageService } from 'primeng/api';
import { AppointmentService } from '../services/appointment.service';
import { PatientService } from '../../patients/services/patient.service';
import { Appointment, AppointmentCreate, AppointmentStatus, FirstMessageReason } from '../../../core/models/appointment';
import { PatientList } from '../../../core/models/patients/patientList';
import { getErrorMessage } from '../../../core/utils/http-error';
import { atTime, parseLocalDate, toLocalIso, toTimeLabel } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { searchListOverlay } from '../../../core/utils/search-list';
import { SLOT_MINUTES, WORKDAY_SLOTS, blocksTime, coversMoment } from '../../../core/utils/appointment-slots';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { MessageDialogComponent } from '../message-dialog/message-dialog.component';

type Slot = { time: string; state: 'free' | 'booked' | 'past' };

@Component({
  selector: 'app-appointment-create',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, DropdownModule, CalendarModule, InputTextareaModule, ButtonModule, InputSwitchModule,
    PageHeaderComponent, LoadErrorComponent, StatusBadgeComponent, MessageDialogComponent
  ],
  templateUrl: './appointment-create.component.html',
  styleUrl: './appointment-create.component.scss'
})
export class AppointmentCreateComponent implements OnInit {

  patientId: string | null = null;
  notes = '';
  isImportant = false;

  patients: PatientList[] = [];
  existingAppointments: Appointment[] = [];
  dataLoading = true;
  loadError = false;
  saving = false;
  submitted = false;
  /** Kaydedilen randevu: hastaya bildirme penceresi bununla açılır, pencere kapanınca randevulara geçilir */
  saved: Appointment | null = null;

  readonly today = new Date();
  readonly isPhone = mediaQuery(PHONE_QUERY);
  readonly searchList = searchListOverlay();
  /** Hasta listesindeki arama hem ada hem telefona bakar */
  readonly searchedFields = ['fullName', 'phoneNumber'];

  selectedDate: Date | null = null;
  timeSlots: Slot[] = [];
  /** Seçilen yarım saatler; hep art arda durur ve tek bir uzun randevu olarak kaydedilir */
  selectedTimes: string[] = [];

  constructor(
    private appointmentService: AppointmentService,
    private patientService: PatientService,
    private messageService: MessageService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.dataLoading = true;
    this.loadError = false;
    forkJoin({ patients: this.patientService.getAll(), appointments: this.appointmentService.getAll() }).subscribe({
      next: ({ patients, appointments }) => {
        this.patients = [...patients].sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
        this.refreshTimeSlots(appointments);
        this.dataLoading = false;
        this.applyQueryParams();
      },
      error: () => { this.loadError = true; this.dataLoading = false; }
    });
  }

  /** Haftalık görünümdeki boş saatten gelince gün ve saat, hasta kartından gelince hasta hazır seçilir */
  private applyQueryParams() {
    const params = this.route.snapshot.queryParamMap;
    const patientId = params.get('patientId');
    if (patientId && this.patients.some(p => p.id === patientId)) this.patientId = patientId;

    const date = params.get('date');
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const day = parseLocalDate(date);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      if (day >= todayStart && day.getDay() !== 0 && day.getDay() !== 6) {
        this.onDateSelect(day);
        const slot = this.timeSlots.find(s => s.time === params.get('time'));
        if (slot?.state === 'free') this.selectedTimes = [slot.time];
      }
    }
  }

  onDateSelect(date: Date) {
    this.selectedDate = date;
    this.selectedTimes = [];
    this.generateTimeSlots();
  }

  /** Telefonda saatler takvimin altında, ekranın dışında kalabilir; gün seçilince görünür */
  showTimes(times: HTMLElement) {
    if (this.isPhone()) setTimeout(() => times.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }

  generateTimeSlots() {
    if (!this.selectedDate) { this.timeSlots = []; return; }
    const now = new Date();
    const day = this.selectedDate;
    this.timeSlots = WORKDAY_SLOTS.map(time => {
      const start = atTime(day, time);
      const state: Slot['state'] = start <= now ? 'past'
        : this.existingAppointments.some(app => blocksTime(app) && coversMoment(app, start)) ? 'booked'
        : 'free';
      return { time, state };
    });
  }

  /** Dolu saatler sonradan gelince seçilen günün saatlerini yeniler; seçim hâlâ boşsa korunur */
  private refreshTimeSlots(appointments: Appointment[]) {
    this.existingAppointments = appointments;
    const keep = this.selectedTimes;
    this.generateTimeSlots();
    this.selectedTimes = keep.every(t => this.timeSlots.find(s => s.time === t)?.state === 'free') ? keep : [];
  }

  /**
   * Seçili saatlerin hemen önündeki ya da arkasındaki saate dokunmak süreyi uzatır,
   * baştaki ya da sondaki seçili saate dokunmak kısaltır, başka bir saate dokunmak seçimi oraya taşır.
   */
  selectTime(slot: Slot) {
    if (slot.state !== 'free') return;
    const order = WORKDAY_SLOTS.indexOf(slot.time);
    const first = WORKDAY_SLOTS.indexOf(this.selectedTimes[0]);
    const last = WORKDAY_SLOTS.indexOf(this.selectedTimes[this.selectedTimes.length - 1]);

    if (!this.selectedTimes.length) this.selectedTimes = [slot.time];
    else if (order === first) this.selectedTimes = this.selectedTimes.slice(1);
    else if (order === last) this.selectedTimes = this.selectedTimes.slice(0, -1);
    else if (order === first - 1) this.selectedTimes = [slot.time, ...this.selectedTimes];
    else if (order === last + 1) this.selectedTimes = [...this.selectedTimes, slot.time];
    else this.selectedTimes = [slot.time];
  }

  isSelected(slot: Slot): boolean {
    return this.selectedTimes.includes(slot.time);
  }

  slotLabel(slot: Slot): string {
    const state = this.isSelected(slot) ? 'seçili' : { free: 'boş', booked: 'dolu', past: 'geçmiş saat' }[slot.state];
    return `${slot.time}, ${state}`;
  }

  get duration(): number {
    return this.selectedTimes.length * SLOT_MINUTES;
  }

  /** "10:00–11:00" */
  get selectedRange(): string {
    if (!this.selectedDate || !this.selectedTimes.length) return '';
    const start = atTime(this.selectedDate, this.selectedTimes[0]);
    const end = new Date(start.getTime() + this.duration * 60000);
    return `${this.selectedTimes[0]}–${toTimeLabel(end)}`;
  }

  get freeCount(): number {
    return this.timeSlots.filter(s => s.state === 'free').length;
  }

  get saveLabel(): string {
    if (this.duration <= SLOT_MINUTES) return 'Randevuyu kaydet';
    return this.isPhone() ? `Randevuyu kaydet, ${this.duration} dk` : `${this.duration} dakikalık randevuyu kaydet`;
  }

  missingPatient(): boolean {
    return this.submitted && !this.patientId;
  }

  missingTime(): string | null {
    if (!this.submitted) return null;
    if (!this.selectedDate) return 'Günü seçin.';
    if (!this.selectedTimes.length) return 'Saati seçin.';
    return null;
  }

  save() {
    this.submitted = true;
    if (this.missingPatient() || this.missingTime()) {
      // İlk eksik alana git
      setTimeout(() => {
        const field = document.querySelector('.ol-field-error')?.closest('.ol-field');
        field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        field?.querySelector<HTMLElement>('.p-dropdown [role=combobox], .ol-slot:not(:disabled)')?.focus({ preventScroll: true });
      });
      return;
    }
    if (this.saving || this.saved) return;

    const payload: AppointmentCreate = {
      patientId: this.patientId!,
      date: toLocalIso(atTime(this.selectedDate!, this.selectedTimes[0])),
      duration: this.duration,
      notes: this.notes,
      isImportant: this.isImportant
    };

    this.saving = true;
    this.appointmentService.create(payload).subscribe({
      next: id => {
        const patient = this.patients.find(p => p.id === payload.patientId)!;
        this.saving = false;
        this.saved = {
          ...payload, id, patientName: patient.fullName, phoneNumber: patient.phoneNumber,
          status: AppointmentStatus.Planned, firstMessageReason: FirstMessageReason.Created
        };
      },
      error: err => {
        this.saving = false;
        this.messageService.add({ severity: 'error', summary: 'Randevu kaydedilemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.'), life: 6000 });
        // Saat bu arada başka bir ekrandan alınmış olabilir
        this.appointmentService.getAll().subscribe(appointments => this.refreshTimeSlots(appointments));
      }
    });
  }

  goToAppointments() {
    this.router.navigate(['/appointments']);
  }
}
