import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';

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
import { PatientCategory, PatientCategoryGroup } from '../../../core/models/patients/patientList';
import { Supervisor } from '../../../core/models/supervisor';
import { getErrorMessage } from '../../../core/utils/http-error';
import { IdCard } from '../../../core/utils/id-card-code';
import { parseLocalDate, toLocalDate } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY, TOUCH_QUERY } from '../../../core/utils/media';
import { searchListOverlay } from '../../../core/utils/search-list';
import { tcknError } from '../../../core/utils/text';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { PhoneDateComponent } from '../../../shared/phone-date/phone-date.component';
import { CAN_SCAN_ID, IdScannerComponent } from '../id-scanner/id-scanner.component';
import { AgeFormatPipe } from '../../../pipes/age-format.pipe';

type RequiredField = 'firstName' | 'lastName' | 'tckn' | 'birthDate';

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
    PageHeaderComponent,
    EmptyStateComponent,
    LoadErrorComponent,
    PhoneDateComponent,
    IdScannerComponent,
    AgeFormatPipe
  ],
  templateUrl: './patient-create.component.html',
  styles: ['.ol-id-scan { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1rem; margin-bottom: 1.1rem; } .ol-hint { flex: 1 1 14rem; margin: 0; }']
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
  readonly isTouch = mediaQuery(TOUCH_QUERY);
  readonly canScanId = CAN_SCAN_ID;
  /** Kimlik okutulduktan sonra neyin kontrol edileceği */
  scannedNote: string | null = null;
  readonly searchList = searchListOverlay();

  // Düzenleme modu: /patients/edit/:id adresinden açılınca dolu gelir
  editPatientId: string | null = null;
  patientLoading: boolean = false;
  patientError = false;
  /** Hasta silinmiş ya da başka bir doktorun, tekrar denemek işe yaramaz */
  patientMissing = false;
  get isEditMode(): boolean { return !!this.editPatientId; }
  /** Alanın gösteremediği hatalı kayıtlı numara, altında yazılır. Eskiden başa yazılan 0, numaranın son rakamını düşürüyordu. */
  invalidPhone: string | null = null;
  phoneTyped = false;
  /** 10 haneye tamamlanmadan çıkılan numarayı maske siler, altında uyarı çıkar */
  phoneCut = false;
  private phoneDigits = 0;
  private phoneCutAt = 0;
  today: Date = new Date();
  supervisors: Supervisor[] = [];
  private activeSupervisors: Supervisor[] = [];
  private patientSupervisor: Supervisor | null = null;

  groupedCategories: PatientCategoryGroup[] = [];
  private activeCategories: PatientCategoryGroup[] | null = null;
  private patientCategories: PatientCategory[] = [];
  listsLoading = true;
  listsError = false;

  constructor(
    private patientService: PatientService,
    private supervisorService: SupervisorService,
    private messageService: MessageService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.editPatientId = this.route.snapshot.paramMap.get('id');
    this.load();
  }

  load() {
    this.loadLists();
    if (this.editPatientId) this.loadPatientForEdit(this.editPatientId);
  }

  // Mevcut bilgileri forma doldurur
  loadPatientForEdit(patientId: string) {
    this.patientLoading = true;
    this.patientError = false;
    this.patientService.getDetail(patientId).subscribe({
      next: p => {
        const birthDate = p.birthDate ? parseLocalDate(p.birthDate) : null;
        // Alanın maskesiyle aynı kural: 2, 3, 4, 5 ya da 8 ile başlayan 10 rakam
        this.invalidPhone = /[2-58]\d{9}/.test(p.phoneNumber.replace(/\D/g, '')) ? null : p.phoneNumber;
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
        this.patientCategories = p.categories || [];
        this.patientSupervisor = p.supervisorId ? { id: p.supervisorId, fullName: p.supervisorFullName.trim() } : null;
        this.setOptions();
        this.patientLoading = false;
      },
      error: err => { this.patientMissing = err.status === 404; this.patientError = true; this.patientLoading = false; }
    });
  }

  // Danışman ve etiket seçenekleri
  loadLists() {
    this.listsLoading = true;
    this.listsError = false;
    forkJoin({ supervisors: this.supervisorService.getAll(), categories: this.patientService.getGroupedCategories() }).subscribe({
      next: ({ supervisors, categories }) => {
        this.activeSupervisors = supervisors;
        this.activeCategories = categories;
        this.setOptions();
        this.listsLoading = false;
      },
      error: () => { this.listsError = true; this.listsLoading = false; }
    });
  }

  // Hastanın sonradan pasife alınmış danışmanı ve etiketleri aktif listelerde yoktur; görünsün ve değiştirilebilsin diye eklenir
  private setOptions() {
    if (!this.activeCategories) return;
    const supervisor = this.patientSupervisor;
    this.supervisors = supervisor && !this.activeSupervisors.some(s => s.id === supervisor.id)
      ? [...this.activeSupervisors, { id: supervisor.id, fullName: `${supervisor.fullName} (pasif)` }]
      : this.activeSupervisors;

    const activeIds = new Set(this.activeCategories.flatMap(g => g.items.map(i => i.id)));
    const passive = this.patientCategories.filter(c => !activeIds.has(c.id));
    this.groupedCategories = passive.length
      ? [...this.activeCategories, { groupId: 'passive', groupName: 'Pasif etiketler', items: passive }]
      : this.activeCategories;
  }

  /** Kaydedilecek numara. Hatalı kayıtlı numaranın yerine yenisi yazılmadıysa diğer bilgiler kaydedilirken eskisi kalır. */
  private get phoneNumber(): string {
    return this.patientModel.phoneNumber || (!this.phoneTyped && this.invalidPhone) || '';
  }

  /** Kimlikten okunanları alanlara yazar; kaydetmeden önce kullanıcı kontrol eder */
  fillFromId(card: IdCard) {
    const { firstName, lastName, tckn, birthDate } = card;
    Object.assign(this.patientModel, { firstName, lastName, tckn, birthDate });
    this.scannedNote = card.nameCut
      ? 'Bilgiler dolduruldu. Ad kimlikteki koda sığmamış, eksik kalan kısmı ve ç, ğ, ı, ö, ş, ü harflerini düzeltin.'
      : 'Bilgiler dolduruldu. Koddaki adda Türkçe harf yoktur; ad ve soyadda ç, ğ, ı, ö, ş, ü harflerini düzeltin.';
  }

  onPhoneInput(event: Event) {
    this.phoneTyped = true;
    this.phoneCut = false;
    this.phoneDigits = (event.target as HTMLInputElement).value.replace(/\D/g, '').length;
  }

  onPhoneBlur() {
    if (this.phoneDigits > 0 && this.phoneDigits < 10) {
      this.phoneCut = true;
      this.phoneCutAt = Date.now();
    }
    this.phoneDigits = 0;
  }

  missing(field: RequiredField): boolean {
    return this.submitted && !this.patientModel[field];
  }

  tcknError(): string | null {
    return this.submitted ? tcknError(this.patientModel.tckn) : null;
  }

  save() {
    this.submitted = true;
    const fields: RequiredField[] = ['firstName', 'lastName', 'tckn', 'birthDate'];
    if (fields.some(f => this.missing(f)) || this.tcknError()) {
      this.messageService.add({ severity: 'warn', summary: 'Eksik bilgi var', detail: 'İşaretli alanları doldurup tekrar kaydedin.' });
      // Telefonda uyarının görünmesi için ilk eksik alana git
      setTimeout(() => document.querySelector('.ol-field-error')?.closest('.ol-field')?.querySelector<HTMLElement>('input, textarea')?.focus());
      return;
    }
    // Numara yazılırken doğrudan Kaydet'e basıldıysa uyarı görülmeden boş kaydedilmesin
    if (this.phoneCut && Date.now() - this.phoneCutAt < 500) {
      this.messageService.add({ severity: 'warn', summary: 'Telefon numarası eksik', detail: 'Numarayı yeniden yazın ya da boş bırakmak için tekrar kaydedin.' });
      return;
    }
    if (this.loading) return;

    this.loading = true;

    const payload: PatientCreate = {
      firstName: this.patientModel.firstName,
      lastName: this.patientModel.lastName,
      tckn: this.patientModel.tckn,
      phoneNumber: this.phoneNumber,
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