import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { AgeFormatPipe } from '../../../pipes/age-format.pipe';
import { PatientService } from '../services/patient.service';
import { CompletedAppointment, PatientCategory, PatientDetail, PatientList } from '../../../core/models/patients/patientList';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { TreatmentImageService } from '../services/treatment-image.service';
import { getErrorMessage } from '../../../core/utils/http-error';
import { dangerConfirmation } from '../../../shared/confirm';
import { AppointmentStatus } from '../../../core/models/appointment';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { initialsOf, searchKey } from '../../../core/utils/text';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    TooltipModule,
    ImageUploadComponent,
    AgeFormatPipe,
    PageHeaderComponent,
    EmptyStateComponent,
    LoadErrorComponent,
    StatusBadgeComponent,
    RowActionsComponent
  ],
  templateUrl: './patient-list.component.html',
  styleUrl: './patient-list.component.scss'
})
export class PatientListComponent implements OnInit {

  patients: PatientList[] = [];
  loading = true;
  loadError = false;

  // Arama: ad, telefon veya TC kimlik numarası (Türkçe harf ve büyük/küçük farkı gözetilmez)
  query = '';
  filtered: PatientList[] = [];
  private searchIndex = new Map<string, string>();

  /** Satırdaki işlemler; her hasta için bir kez hazırlanır */
  rowActions = new Map<string, RowAction[]>();

  /** Telefonda tablo yerine kart listesi, en fazla bu kadar kart (sonra "Daha fazla göster") */
  readonly isPhone = mediaQuery(PHONE_QUERY);
  phoneLimit = 25;

  readonly completedStatus = AppointmentStatus.Completed;

  uploadDialogVisible = false;
  selectedPatientIdForUpload = '';
  uploadPatientName = '';

  // Hasta profili ve işlem geçmişi penceresi
  detailDialogVisible = false;
  detailPatientId = '';
  private detailRequests = new Subscription();
  detailLoading = false;
  detailError = false;
  selectedPatientDetail: PatientDetail | null = null;
  historyRecords: CompletedAppointment[] = [];
  appointmentsLoading = false;
  historyError = false;

  constructor(
    private patientService: PatientService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private treatmentImageService: TreatmentImageService,
    private router: Router
  ) {}

  ngOnInit() {
    this.getPatients();
  }

  getPatients() {
    this.loading ||= this.loadError;
    this.loadError = false;
    this.patientService.getAll().subscribe({
      next: patients => {
        this.patients = patients;
        this.searchIndex = new Map(patients.map(p => [p.id, searchKey(`${p.fullName} ${p.phoneNumber} ${p.tckn}`) + ' ' + (p.phoneNumber || '').replace(/\D/g, '')]));
        this.rowActions = new Map(patients.map(p => [p.id, this.buildActions(p)]));
        this.applyFilter();
        this.loading = false;
      },
      error: () => { this.loadError = true; this.loading = false; }
    });
  }

  applyFilter() {
    const words = searchKey(this.query).split(/\s+/).filter(Boolean);
    this.filtered = words.length
      ? this.patients.filter(p => words.every(w => this.searchIndex.get(p.id)!.includes(w)))
      : this.patients;
    this.phoneLimit = 25;
  }

  initials(fullName: string): string {
    return initialsOf(fullName);
  }

  private buildActions(p: PatientList): RowAction[] {
    return [
      { label: 'Hasta kartı', icon: 'pi pi-id-card', command: () => this.openDetailDialog(p.id) },
      { label: 'Bilgileri düzenle', icon: 'pi pi-pencil', command: () => this.router.navigate(['/patients/edit', p.id]) },
      { label: 'Randevu ver', icon: 'pi pi-calendar-plus', command: () => this.router.navigate(['/appointments/create'], { queryParams: { patientId: p.id } }) },
      { label: 'Fotoğraf yükle', icon: 'pi pi-camera', command: () => this.openUploadDialog(p.id, p.fullName) },
      { label: 'Önce / sonra', icon: 'pi pi-images', command: () => this.router.navigate(['/patients/presentation', p.id]) },
      { label: 'Hastayı sil', icon: 'pi pi-trash', danger: true, command: () => this.deletePatient(p) }
    ];
  }

  openDetailDialog(patientId: string) {
    // Önceki hastanın geç gelen yanıtı bu karta yazılmasın
    this.detailRequests.unsubscribe();
    this.detailRequests = new Subscription();
    this.detailPatientId = patientId;
    this.detailDialogVisible = true;
    this.detailLoading = true;
    this.detailError = false;
    this.selectedPatientDetail = null;

    this.detailRequests.add(this.patientService.getDetail(patientId).subscribe({
      next: patient => {
        this.selectedPatientDetail = patient;
        this.detailLoading = false;
      },
      error: () => { this.detailError = true; this.detailLoading = false; }
    }));

    this.loadHistory();
  }

  loadHistory() {
    this.appointmentsLoading = true;
    this.historyError = false;
    this.historyRecords = [];

    this.detailRequests.add(this.patientService.getCompletedAppointments(this.detailPatientId).subscribe({
      next: records => {
        // En yeni işlem en üstte
        this.historyRecords = [...records].sort((a, b) => b.date.localeCompare(a.date));
        this.appointmentsLoading = false;
      },
      error: () => { this.historyError = true; this.appointmentsLoading = false; }
    }));
  }

  openUploadDialog(patientId: string, patientName: string) {
    this.selectedPatientIdForUpload = patientId;
    this.uploadPatientName = patientName;
    this.uploadDialogVisible = true;
  }

  deletePatient(patient: PatientList) {
    this.confirmationService.confirm(dangerConfirmation({
      header: 'Hastayı sil',
      message: `${patient.fullName} adlı hastanın tüm randevuları, tedavi geçmişi ve fotoğrafları kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
      acceptLabel: 'Kalıcı olarak sil',
      accept: () => {
        this.patientService.delete(patient.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Hasta silindi', detail: `${patient.fullName} ve tüm kayıtları silindi.` });
            this.getPatients();
          },
          error: err => {
            this.messageService.add({ severity: 'error', summary: 'Hasta silinemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.') });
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

  categoryNames(categories: PatientCategory[]): string {
    return (categories || []).map(c => c.name).join(', ');
  }
}
