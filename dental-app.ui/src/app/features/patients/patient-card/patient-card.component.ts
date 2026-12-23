import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { ConfirmationService, MessageService } from 'primeng/api';

import { AppointmentStatus } from '../../../core/models/appointment';
import { CompletedAppointment, PatientDetail } from '../../../core/models/patients/patientList';
import { getErrorMessage } from '../../../core/utils/http-error';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { callLink, whatsAppChat } from '../../../core/utils/phone';
import { initialsOf } from '../../../core/utils/text';
import { AgeFormatPipe } from '../../../pipes/age-format.pipe';
import { dangerConfirmation } from '../../../shared/confirm';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { PatientService } from '../services/patient.service';
import { TreatmentImageService } from '../services/treatment-image.service';

/**
 * Hasta kartı ve fotoğraf yükleme pencereleri. Hastalar ve Randevular ekranlarından açılır:
 * <app-patient-card #patientCard></app-patient-card> ve patientCard.open(hastaId)
 */
@Component({
  selector: 'app-patient-card',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ButtonModule, AgeFormatPipe, EmptyStateComponent, LoadErrorComponent, SHEET_DIALOG, StatusBadgeComponent,
    ImageUploadComponent
  ],
  templateUrl: './patient-card.component.html',
  styleUrl: './patient-card.component.scss'
})
export class PatientCardComponent {

  visible = false;
  patientId = '';
  patient: PatientDetail | null = null;
  loading = false;
  error = false;
  private requests = new Subscription();

  history: CompletedAppointment[] = [];
  historyLoading = false;
  historyError = false;
  readonly completedStatus = AppointmentStatus.Completed;

  uploadVisible = false;
  uploadId = '';
  uploadName = '';

  readonly isPhone = mediaQuery(PHONE_QUERY);
  readonly initials = initialsOf;
  readonly callLink = callLink;
  readonly whatsAppChat = whatsAppChat;

  constructor(
    private patientService: PatientService,
    private treatmentImageService: TreatmentImageService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {}

  open(patientId: string) {
    // Önceki hastanın geç gelen yanıtı bu karta yazılmasın
    this.requests.unsubscribe();
    this.requests = new Subscription();
    this.patientId = patientId;
    this.visible = true;
    this.loading = true;
    this.error = false;
    this.patient = null;

    this.requests.add(this.patientService.getDetail(patientId).subscribe({
      next: patient => {
        this.patient = patient;
        this.loading = false;
      },
      error: () => { this.error = true; this.loading = false; }
    }));

    this.loadHistory();
  }

  loadHistory() {
    this.historyLoading = true;
    this.historyError = false;
    this.history = [];

    this.requests.add(this.patientService.getCompletedAppointments(this.patientId).subscribe({
      next: records => {
        // En yeni işlem en üstte
        this.history = [...records].sort((a, b) => b.date.localeCompare(a.date));
        this.historyLoading = false;
      },
      error: () => { this.historyError = true; this.historyLoading = false; }
    }));
  }

  /** Kart açıksa kapanır, yerine fotoğraf yükleme gelir */
  openUpload(patientId: string, patientName: string) {
    this.visible = false;
    this.uploadId = patientId;
    this.uploadName = patientName;
    this.uploadVisible = true;
  }

  deleteProfilePhoto() {
    const patient = this.patient;
    if (!patient?.profilePhotoId) return;
    this.confirmationService.confirm(dangerConfirmation({
      header: 'Profil fotoğrafını sil',
      message: `${patient.firstName} ${patient.lastName} adlı hastanın profil fotoğrafı silinecek. Sonra yenisini yükleyebilirsiniz.`,
      acceptLabel: 'Fotoğrafı sil',
      accept: () => {
        this.treatmentImageService.deletePatientImage(patient.profilePhotoId!).subscribe({
          next: () => {
            patient.profilePhotoUrl = null;
            patient.profilePhotoId = null;
            this.messageService.add({ severity: 'success', summary: 'Silindi', detail: 'Profil fotoğrafı silindi.' });
          },
          error: err => {
            this.messageService.add({ severity: 'error', summary: 'Hata', detail: getErrorMessage(err, 'Profil fotoğrafı silinemedi.') });
          }
        });
      }
    }));
  }
}
