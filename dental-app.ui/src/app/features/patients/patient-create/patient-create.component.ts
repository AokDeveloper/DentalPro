import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { KeyFilterModule } from 'primeng/keyfilter';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { MultiSelectModule } from 'primeng/multiselect';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { MessageService } from 'primeng/api';

import { PatientService } from '../services/patient.service';
import { SupervisorService } from '../../supervisors/services/supervisor.service';
import { PatientCreate } from '../../../core/models/patients/patientCreate';
import { PatientCategoryGroup } from '../../../core/models/patients/patientList';
import { Supervisor } from '../../../core/models/supervisor';
import { getErrorMessage } from '../../../core/utils/http-error';
import { parseLocalDate, toLocalDate } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';

type RequiredField = 'firstName' | 'lastName' | 'tckn' | 'birthDate' | 'phoneNumber';

@Component({
  selector: 'app-patient-create',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule, 
    InputTextModule, 
    InputMaskModule, 
    KeyFilterModule, 
    CalendarModule, 
    ButtonModule, 
    DropdownModule,
    MultiSelectModule,
    InputTextareaModule,
    PageHeaderComponent
  ],
  templateUrl: './patient-create.component.html'
})
export class PatientCreateComponent implements OnInit {

  patientModel: any = {
    firstName: '',
    lastName: '',
    tckn: '',
    phoneNumber: '',
    birthDate: null,
    supervisorId: null,
    selectedCategoryIds: [],
    patientNotes: ''
  };

  loading: boolean = false;
  /** Kaydet'e basıldıktan sonra eksik alanların altında uyarı görünür */
  submitted = false;
  readonly isPhone = mediaQuery(PHONE_QUERY);

  // Düzenleme modu: /patients/edit/:id adresinden açılınca dolu gelir
  editPatientId: string | null = null;
  patientLoading: boolean = false;
  get isEditMode(): boolean { return !!this.editPatientId; }
  today: Date = new Date();
  supervisors: Supervisor[] = [];

  groupedCategories: PatientCategoryGroup[] = [];
  categoriesLoading: boolean = true;

  constructor(
    private patientService: PatientService,
    private supervisorService: SupervisorService,
    private messageService: MessageService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.loadSupervisors();
    this.loadCategories(); 

    this.editPatientId = this.route.snapshot.paramMap.get('id');
    if (this.editPatientId) {
      this.loadPatientForEdit(this.editPatientId);
    }
  }

  // Mevcut bilgileri forma doldurur
  loadPatientForEdit(patientId: string) {
    this.patientLoading = true;
    this.patientService.getDetail(patientId).subscribe({
      next: p => {
        const birthDate = p.birthDate ? parseLocalDate(p.birthDate) : null;
        this.patientModel = {
          firstName: p.firstName,
          lastName: p.lastName,
          tckn: p.tckn,
          phoneNumber: p.phoneNumber,
          birthDate: birthDate,
          supervisorId: p.supervisorId,
          selectedCategoryIds: (p.categories || []).map(c => c.id),
          patientNotes: p.patientNotes || ''
        };
        this.patientLoading = false;
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Hasta bilgileri yüklenemedi.' });
        this.patientLoading = false;
      }
    });
  }

  loadCategories() {
    this.categoriesLoading = true;
    this.patientService.getGroupedCategories().subscribe({
      next: groups => {
        this.groupedCategories = groups;
        this.categoriesLoading = false;
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Hata',
          detail: 'Kategori listesi yüklenirken bir sorun oluştu.'
        });
        this.categoriesLoading = false;
      }
    });
  }

  loadSupervisors() {
    this.supervisorService.getAll().subscribe({
      next: supervisors => {
        this.supervisors = supervisors;
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Hata',
          detail: 'Danışman hoca listesi yüklenirken bir sorun oluştu.'
        });
      }
    });
  }

  missing(field: RequiredField): boolean {
    return this.submitted && !this.patientModel[field];
  }

  tcknError(): string | null {
    if (!this.submitted) return null;
    const tckn: string = this.patientModel.tckn || '';
    if (!tckn) return 'TC kimlik numarasını yazın.';
    return tckn.length === 11 ? null : `11 hane olmalı, şu an ${tckn.length} hane.`;
  }

  save() {
    this.submitted = true;
    const fields: RequiredField[] = ['firstName', 'lastName', 'tckn', 'birthDate', 'phoneNumber'];
    if (fields.some(f => this.missing(f)) || this.tcknError()) {
      this.messageService.add({ severity: 'warn', summary: 'Eksik bilgi var', detail: 'İşaretli alanları doldurup tekrar kaydedin.' });
      // Telefonda uyarının görünmesi için ilk eksik alana git
      setTimeout(() => document.querySelector('.ol-field-error')?.closest('.ol-field')?.querySelector<HTMLElement>('input, textarea')?.focus());
      return;
    }
    if (this.loading) return;

    this.loading = true;

    const payload: PatientCreate = {
      firstName: this.patientModel.firstName,
      lastName: this.patientModel.lastName,
      tckn: this.patientModel.tckn,
      phoneNumber: this.patientModel.phoneNumber,
      birthDate: toLocalDate(new Date(this.patientModel.birthDate)),
      supervisorId: this.patientModel.supervisorId,
      selectedCategoryIds: this.patientModel.selectedCategoryIds,
      patientNotes: this.patientModel.patientNotes
    };

    if (this.isEditMode) {
      this.patientService.update(this.editPatientId!, payload).subscribe({
        next: () => {
          // Bildirim uygulama genelinde gösterildiği için sayfa değişince de görünmeye devam eder
          this.messageService.add({ severity: 'success', summary: 'Kaydedildi', detail: `${payload.firstName} ${payload.lastName} adlı hastanın bilgileri güncellendi.` });
          this.router.navigate(['/patients']);
        },
        error: (err) => {
          this.messageService.add({ severity: 'error', summary: 'Kaydedilemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.'), life: 6000 });
          this.loading = false;
        }
      });
      return;
    }

    this.patientService.create(payload).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Hasta kaydedildi', detail: `${payload.firstName} ${payload.lastName} listeye eklendi.` });
        this.router.navigate(['/patients']);
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Kaydedilemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.'), life: 6000 });
        this.loading = false;
      }
    });
  }
}