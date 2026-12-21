import { Supervisor } from './../../../core/models/supervisor';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

// PrimeNG Modülleri
import { InputTextModule } from 'primeng/inputtext';
import { InputMaskModule } from 'primeng/inputmask';
import { KeyFilterModule } from 'primeng/keyfilter';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DropdownModule } from 'primeng/dropdown';
import { MultiSelectModule } from 'primeng/multiselect';
import { InputTextareaModule } from 'primeng/inputtextarea'; // 🌟 YENİ EKLENDİ (Textarea için)
import { MessageService } from 'primeng/api';

import { PatientService } from '../services/patient.service';
import { SupervisorService } from '../../supervisors/services/supervisor.service';
import { PatientCreate } from '../../../core/models/patients/patientCreate';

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
    ToastModule,
    DropdownModule,
    MultiSelectModule,
    InputTextareaModule // 🌟 YENİ EKLENDİ
  ],
  providers: [MessageService],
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
    patientNotes: '' // 🌟 YENİ EKLENDİ (Model içine)
  };

  loading: boolean = false;

  // Düzenleme modu: /patients/edit/:id adresinden açılınca dolu gelir
  editPatientId: string | null = null;
  patientLoading: boolean = false;
  get isEditMode(): boolean { return !!this.editPatientId; }
  today: Date = new Date();
  supervisors: any[] = [];
  
  groupedCategories: any[] = []; 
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
    this.patientService.getPatientDetail(patientId).subscribe({
      next: (res: any) => {
        const p = res.patient;
        let birthDate: Date | null = null;
        if (p.birthDate) {
          // "YYYY-MM-DD" yerel tarih olarak okunur (saat dilimi kayması olmasın)
          const [y, m, d] = String(p.birthDate).split('-').map(Number);
          birthDate = new Date(y, m - 1, d);
        }
        this.patientModel = {
          firstName: p.firstName,
          lastName: p.lastName,
          tckn: p.tckn,
          phoneNumber: p.phoneNumber,
          birthDate: birthDate,
          supervisorId: p.supervisorId,
          selectedCategoryIds: (p.categories || []).map((c: any) => c.id),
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

  private serverError(err: any, fallback: string): string {
    const body = err?.error;
    const fieldErrors = body?.errors ? Object.values(body.errors).flat() : [];
    if (fieldErrors.length > 0) return String(fieldErrors[0]);
    if (body?.detail && err.status !== 500) return body.detail;
    return fallback;
  }

  loadCategories() {
    this.categoriesLoading = true;
    this.patientService.getGroupedCategories().subscribe({
      next: (response: any) => {
        let extractedData = response.categories || response.items || response.data || response.$values || response;

        if (Array.isArray(extractedData)) {
            this.groupedCategories = extractedData;
        } else {
            this.groupedCategories = []; 
        }
        
        this.categoriesLoading = false;
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Hata',
          detail: 'Kategori listesi yüklenirken bir sorun oluştu.'
        });
        console.error('Categories load error:', err); 
        this.categoriesLoading = false;
      }
    });
  }

  loadSupervisors() {
    this.supervisorService.getList().subscribe({
      next: (response: any) => { 
        this.supervisors = response.supervisors; 
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Hata',
          detail: 'Danışman hoca listesi yüklenirken bir sorun oluştu.'
        });
        console.error('Supervisor load error:', err);
      }
    });
  }

  save() {
    // Sunucu bu alanların hepsini zorunlu tutuyor (TCKN ve doğum tarihi boş giderse kayıt reddedilir)
    if (!this.patientModel.firstName || !this.patientModel.lastName || !this.patientModel.tckn
        || !this.patientModel.birthDate || !this.patientModel.phoneNumber) {
      this.messageService.add({ 
        severity: 'warn', 
        summary: 'Uyarı', 
        detail: 'Lütfen Ad, Soyad, T.C. Kimlik Numarası, Doğum Tarihi ve Telefon Numarası alanlarını doldurunuz.' 
      });
      return;
    }

    if (this.patientModel.tckn.length !== 11) {
      this.messageService.add({ 
        severity: 'warn', 
        summary: 'Uyarı', 
        detail: 'T.C. Kimlik Numarası 11 haneli olmalıdır.' 
      });
      return;
    }

    this.loading = true;

    // Tarih Dönüşümü (YYYY-MM-DD)
    let formattedDate = '';
    if (this.patientModel.birthDate) {
      const dateObj = new Date(this.patientModel.birthDate);
      const year = dateObj.getFullYear();
      const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
      const day = dateObj.getDate().toString().padStart(2, '0');
      formattedDate = `${year}-${month}-${day}`; 
    }

    const payload: PatientCreate = {
      firstName: this.patientModel.firstName,
      lastName: this.patientModel.lastName,
      tckn: this.patientModel.tckn,
      phoneNumber: this.patientModel.phoneNumber,
      birthDate: formattedDate,
      supervisorId: this.patientModel.supervisorId,
      selectedCategoryIds: this.patientModel.selectedCategoryIds,
      patientNotes: this.patientModel.patientNotes // 🌟 YENİ EKLENDİ (Veritabanına gidecek payload)
    } as any;

    if (this.isEditMode) {
      this.patientService.updatePatient(this.editPatientId!, payload).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Başarılı', detail: 'Hasta bilgileri güncellendi.' });
          setTimeout(() => { this.router.navigate(['/patients']); }, 1000);
        },
        error: (err) => {
          this.messageService.add({ severity: 'error', summary: 'Hata', detail: this.serverError(err, 'Hasta bilgileri güncellenirken bir sorun oluştu.'), life: 6000 });
          this.loading = false;
        }
      });
      return;
    }

    this.patientService.createPatient(payload).subscribe({
      next: (res) => {
        this.messageService.add({ 
          severity: 'success', 
          summary: 'Başarılı', 
          detail: 'Hasta kaydı başarıyla oluşturuldu.' 
        });
        
        setTimeout(() => { 
          this.router.navigate(['/patients']); 
        }, 1000);
      },
      error: (err) => {
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Hata', 
          detail: this.serverError(err, 'Hasta kaydedilirken bir sorun oluştu.'),
          life: 6000
        });
        this.loading = false;
      }
    });
  }
}