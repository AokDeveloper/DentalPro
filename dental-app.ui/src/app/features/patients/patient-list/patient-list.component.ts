import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { AgeFormatPipe } from '../../../pipes/age-format.pipe';
import { PatientService } from '../services/patient.service';
import { PatientCategory, PatientList } from '../../../core/models/patients/patientList';
import { PatientCardComponent } from '../patient-card/patient-card.component';
import { PatientImportComponent } from '../patient-import/patient-import.component';
import { getErrorMessage } from '../../../core/utils/http-error';
import { dangerConfirmation } from '../../../shared/confirm';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { onReturn } from '../../../core/utils/resume';
import { initialsOf, searchKey } from '../../../core/utils/text';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { ReachedDirective } from '../../../shared/reached.directive';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';
import { RowTapDirective } from '../../../shared/row-tap.directive';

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
    TooltipModule,
    PatientCardComponent,
    PatientImportComponent,
    AgeFormatPipe,
    PageHeaderComponent,
    EmptyStateComponent,
    LoadErrorComponent,
    RowActionsComponent,
    RowTapDirective,
    ReachedDirective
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

  @ViewChild(PatientCardComponent) patientCard!: PatientCardComponent;

  constructor(
    private patientService: PatientService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private router: Router
  ) {
    onReturn(() => this.getPatients(true));
  }

  ngOnInit() {
    this.getPatients();
  }

  /** quiet: liste yerinde dururken arkada yenilenir, yenilenemezse eskisi kalır */
  getPatients(quiet = false) {
    quiet &&= !this.loadError && !this.loading;
    this.loading ||= this.loadError;
    this.loadError = false;
    this.patientService.getAll().subscribe({
      next: patients => {
        this.patients = [...patients].sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
        this.searchIndex = new Map(patients.map(p => [p.id, searchKey(`${p.fullName} ${p.phoneNumber} ${p.tckn}`) + ' ' + (p.phoneNumber || '').replace(/\D/g, '')]));
        this.rowActions = new Map(patients.map(p => [p.id, this.buildActions(p)]));
        this.applyFilter();
        this.loading = false;
      },
      error: () => { this.loadError = !quiet; this.loading = false; }
    });
  }

  onSearch() {
    this.phoneLimit = 25;
    this.applyFilter();
  }

  private applyFilter() {
    const words = searchKey(this.query).split(/\s+/).filter(Boolean);
    this.filtered = words.length
      ? this.patients.filter(p => words.every(w => this.searchIndex.get(p.id)!.includes(w)))
      : this.patients;
  }

  initials(fullName: string): string {
    return initialsOf(fullName);
  }

  private buildActions(p: PatientList): RowAction[] {
    return [
      { label: 'Hasta kartı', icon: 'pi pi-id-card', command: () => this.patientCard.open(p.id) },
      { label: 'Bilgileri düzenle', icon: 'pi pi-pencil', command: () => this.router.navigate(['/patients/edit', p.id]) },
      { label: 'Randevu ver', icon: 'pi pi-calendar-plus', command: () => this.router.navigate(['/appointments/create'], { queryParams: { patientId: p.id } }) },
      { label: 'Fotoğraf yükle', icon: 'pi pi-camera', command: () => this.patientCard.openUpload(p.id, p.fullName) },
      { label: 'Önce / sonra', icon: 'pi pi-images', command: () => this.router.navigate(['/patients/presentation', p.id]) },
      { label: 'Hastayı sil', icon: 'pi pi-trash', danger: true, command: () => this.deletePatient(p) }
    ];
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

  categoryNames(categories: PatientCategory[]): string {
    return (categories || []).map(c => c.name).join(', ');
  }
}
