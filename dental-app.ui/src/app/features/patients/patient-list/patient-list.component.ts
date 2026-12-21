import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { AgeFormatPipe } from '../../../pipes/age-format.pipe';
import { PatientService } from '../services/patient.service';
import { CompletedAppointment, PatientCategory, PatientDetail, PatientList } from '../../../core/models/patients/patientList';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { TreatmentImageService } from '../services/treatment-image.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { dangerConfirmation } from '../../../shared/confirm';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    ImageUploadComponent,
    TagModule,
    TooltipModule,
    AgeFormatPipe
  ],
  templateUrl: './patient-list.component.html'
})
export class PatientListComponent implements OnInit {

  patients: PatientList[] = [];
  loading = true;

  uploadDialogVisible = false;
  selectedPatientIdForUpload = '';

  // Hasta profili ve işlem geçmişi penceresi
  detailDialogVisible = false;
  detailLoading = false;
  selectedPatientDetail: PatientDetail | null = null;
  historyRecords: CompletedAppointment[] = [];
  appointmentsLoading = false;

  constructor(
    private patientService: PatientService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private treatmentImageService: TreatmentImageService
  ) {}

  ngOnInit() {
    this.getPatients();
  }

  getPatients() {
    this.patientService.getAll().subscribe({
      next: patients => {
        this.patients = patients;
        this.loading = false;
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Hasta listesi yüklenemedi.' });
        this.loading = false;
      }
    });
  }

  openDetailDialog(patientId: string) {
    this.detailDialogVisible = true;
    this.detailLoading = true;
    this.appointmentsLoading = true;
    this.selectedPatientDetail = null;
    this.historyRecords = [];

    this.patientService.getDetail(patientId).subscribe({
      next: patient => {
        this.selectedPatientDetail = patient;
        this.detailLoading = false;
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Hasta detayları yüklenemedi.' });
        this.detailLoading = false;
      }
    });

    this.patientService.getCompletedAppointments(patientId).subscribe({
      next: records => {
        this.historyRecords = records;
        this.appointmentsLoading = false;
      },
      error: () => {
        this.appointmentsLoading = false;
      }
    });
  }

  openUploadDialog(patientId: string) {
    this.selectedPatientIdForUpload = patientId;
    this.uploadDialogVisible = true;
  }

  handleUploadSuccess() {
    this.uploadDialogVisible = false;
  }

  deletePatient(patient: PatientList) {
    this.confirmationService.confirm(dangerConfirmation({
      header: 'Hastayı sil',
      message: `${patient.fullName} adlı hastanın tüm randevuları, tedavi geçmişi ve fotoğrafları kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
      acceptLabel: 'Kalıcı olarak sil',
      accept: () => {
        this.patientService.delete(patient.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'İşlem Başarılı',
              detail: 'Hasta kaydı ve ilgili veriler kalıcı olarak silindi.'
            });
            this.getPatients();
          },
          error: err => {
            this.messageService.add({ severity: 'error', summary: 'Silme Hatası', detail: getErrorMessage(err, 'Beklenmeyen bir sorun oluştu.') });
          }
        });
      }
    }));
  }

  deleteProfilePhoto() {
    const detail = this.selectedPatientDetail;
    if (!detail?.profilePhotoId) return;
    this.confirmationService.confirm(dangerConfirmation({
      header: 'Profil fotoğrafını sil',
      message: `${detail.firstName} ${detail.lastName} adlı hastanın profil fotoğrafı silinecek. Sonra yenisini yükleyebilirsiniz.`,
      acceptLabel: 'Fotoğrafı sil',
      accept: () => {
        this.treatmentImageService.deletePatientImage(detail.profilePhotoId!).subscribe({
          next: () => {
            detail.profilePhotoUrl = null;
            detail.profilePhotoId = null;
            this.messageService.add({ severity: 'success', summary: 'Silindi', detail: 'Profil fotoğrafı silindi.' });
          },
          error: err => {
            this.messageService.add({ severity: 'error', summary: 'Hata', detail: getErrorMessage(err, 'Profil fotoğrafı silinemedi.') });
          }
        });
      }
    }));
  }

  getCategoryNames(categories: PatientCategory[]): string {
    return (categories || []).map(c => c.name).join(', ');
  }
}
