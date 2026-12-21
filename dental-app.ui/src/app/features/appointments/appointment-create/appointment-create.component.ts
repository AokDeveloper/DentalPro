import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { InputSwitchModule } from 'primeng/inputswitch';
import { AppointmentService } from '../services/appointment.service';
import { PatientService } from '../../patients/services/patient.service';
import { Appointment, AppointmentCreate } from '../../../core/models/appointment';
import { PatientList } from '../../../core/models/patients/patientList';
import { getErrorMessage } from '../../../core/utils/http-error';
import { atTime, toLocalIso } from '../../../core/utils/date-time';
import { SLOT_MINUTES, WORKDAY_SLOTS, blocksTime, coversMoment } from '../../../core/utils/appointment-slots';

@Component({
  selector: 'app-appointment-create',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, CalendarModule, InputTextareaModule, ButtonModule, ToastModule, InputSwitchModule],
  providers: [MessageService],
  templateUrl: './appointment-create.component.html'
})
export class AppointmentCreateComponent implements OnInit {

  appointmentModel: { patientId: string | null; notes: string; isImportant: boolean } = {
    patientId: null,
    notes: '',
    isImportant: false
  };

  patients: PatientList[] = [];
  loading = false;

  selectedDate: Date | null = null;
  /** Seçilen yarım saatlik bloklar; art arda seçilenler tek uzun randevu olur */
  selectedTimes: string[] = [];
  timeSlots: { time: string, isBooked: boolean }[] = [];
  existingAppointments: Appointment[] = [];
  today: Date = new Date();

  constructor(
    private appointmentService: AppointmentService,
    private patientService: PatientService,
    private messageService: MessageService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadPatients();
    this.loadAppointments();
  }

  loadPatients() {
    this.patientService.getAll().subscribe({
      next: patients => { this.patients = patients; },
      error: () => { this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Hastalar yüklenemedi.' }); }
    });
  }

  loadAppointments() {
    this.appointmentService.getAll().subscribe({
      next: appointments => { this.existingAppointments = appointments; },
      error: () => { this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Dolu saatler yüklenemedi.' }); }
    });
  }

  onDateSelect(date: Date) {
    this.selectedDate = date;
    this.selectedTimes = [];
    this.generateTimeSlots();
  }

  /** Geçmişte kalan ya da başka bir randevunun süresi içine düşen saat seçilemez */
  private isSlotBooked(slotStart: Date, now: Date): boolean {
    if (slotStart <= now) return true;
    return this.existingAppointments.some(app => app.date && blocksTime(app) && coversMoment(app, slotStart));
  }

  generateTimeSlots() {
    if (!this.selectedDate) { this.timeSlots = []; return; }
    const now = new Date();
    this.timeSlots = WORKDAY_SLOTS.map(time => ({
      time,
      isBooked: this.isSlotBooked(atTime(this.selectedDate!, time), now)
    }));
  }

  selectTime(slot: { time: string, isBooked: boolean }) {
    if (slot.isBooked) return;

    const index = this.selectedTimes.indexOf(slot.time);
    if (index > -1) {
      this.selectedTimes.splice(index, 1);
    } else {
      this.selectedTimes.push(slot.time);
    }
    this.selectedTimes.sort();
  }

  /** Randevu tek parça kaydedilir (başlangıç + süre); seçilen saatler arasında boşluk olmamalı */
  private areSelectedTimesContiguous(): boolean {
    const minutes = this.selectedTimes.map(t => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    });
    return minutes.every((v, i) => i === 0 || v - minutes[i - 1] === SLOT_MINUTES);
  }

  save() {
    if (!this.appointmentModel.patientId || !this.selectedDate || this.selectedTimes.length === 0) {
      this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Lütfen seçimleri tamamlayın.' });
      return;
    }

    if (!this.areSelectedTimesContiguous()) {
      this.messageService.add({ severity: 'warn', summary: 'Uyarı', detail: 'Birden fazla saat seçerken saatler art arda olmalıdır (ör. 10:00, 10:30, 11:00).' });
      return;
    }

    this.loading = true;

    // En erken saat başlangıç, seçilen blok sayısı süre olur (ör. 3 blok = 90 dakika)
    const duration = this.selectedTimes.length * SLOT_MINUTES;
    const payload: AppointmentCreate = {
      patientId: this.appointmentModel.patientId,
      date: toLocalIso(atTime(this.selectedDate, this.selectedTimes[0])),
      duration,
      notes: this.appointmentModel.notes,
      isImportant: this.appointmentModel.isImportant
    };

    this.appointmentService.create(payload).subscribe({
      next: () => {
        const message = duration > SLOT_MINUTES
          ? `${duration} dakikalık randevu başarıyla kaydedildi.`
          : 'Randevu başarıyla oluşturuldu.';
        this.messageService.add({ severity: 'success', summary: 'Başarılı', detail: message });
        setTimeout(() => { this.router.navigate(['/appointments']); }, 1000);
      },
      error: err => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: getErrorMessage(err, 'Randevu kaydedilemedi.'), life: 6000 });
        this.loading = false;
      }
    });
  }
}
