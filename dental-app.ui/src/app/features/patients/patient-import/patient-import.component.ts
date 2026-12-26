import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { MessageService } from 'primeng/api';

import { ImportSupervisor, PatientImportResult } from '../../../core/models/patients/patientImport';
import { Supervisor } from '../../../core/models/supervisor';
import { getErrorMessage } from '../../../core/utils/http-error';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';
import { SupervisorService } from '../../supervisors/services/supervisor.service';
import { PatientService } from '../services/patient.service';

/** Hastaları Excel'den toplu ekleme penceresi: boş şablon indirilir, doldurulan dosya önce kontrol edilir, onaylanınca kaydedilir */
@Component({
  selector: 'app-patient-import',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, DropdownModule, SHEET_DIALOG],
  templateUrl: './patient-import.component.html',
  styleUrl: './patient-import.component.scss'
})
export class PatientImportComponent {
  /** Hastalar eklendi (liste yenilensin) */
  @Output() imported = new EventEmitter<void>();

  visible = false;
  downloading = false;
  checking = false;
  saving = false;
  /** Hastalar eklendi; pencere yalnızca eklenemeyen satırları göstermek için açık */
  saved = false;
  error: string | null = null;

  file: File | null = null;
  result: PatientImportResult | null = null;
  supervisors: Supervisor[] = [];
  /** Dosyada kayıtlı adından farklı yazılmış hocalar; eşleşmeleri kullanıcı onaylar ya da değiştirir */
  toConfirm: ImportSupervisor[] = [];

  private patientService = inject(PatientService);
  private supervisorService = inject(SupervisorService);
  private messageService = inject(MessageService);

  open() {
    this.reset();
    this.visible = true;
  }

  reset() {
    this.file = null;
    this.result = null;
    this.toConfirm = [];
    this.error = null;
    this.saved = false;
  }

  downloadTemplate() {
    this.downloading = true;
    this.error = null;
    this.patientService.getImportTemplate().subscribe({
      next: blob => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'hasta-sablonu.xlsx';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
        this.downloading = false;
      },
      error: () => { this.error = 'Şablon indirilemedi, biraz sonra tekrar deneyin.'; this.downloading = false; }
    });
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // Excel'de düzeltilen aynı dosya yeniden seçilebilsin
    if (!file || this.checking) return;

    this.reset();
    this.file = file;
    this.checking = true;
    forkJoin({ result: this.patientService.checkImport(file), supervisors: this.supervisorService.getAll() }).subscribe({
      next: ({ result, supervisors }) => {
        const names = new Map(supervisors.map(s => [s.id, s.fullName]));
        this.supervisors = supervisors;
        this.result = result;
        this.toConfirm = result.supervisors.filter(s => !s.supervisorId || names.get(s.supervisorId) !== s.name);
        this.checking = false;
      },
      error: err => { this.fail(err, 'Dosya kontrol edilemedi, biraz sonra tekrar deneyin.'); this.checking = false; }
    });
  }

  save() {
    if (this.saving || !this.file || !this.result) return;
    this.saving = true;
    this.error = null;
    this.patientService.saveImport(this.file, this.result.supervisors).subscribe({
      next: result => {
        this.saving = false;
        this.saved = true;
        this.result = result;
        this.messageService.add({ severity: 'success', summary: 'Hastalar eklendi', detail: `${result.readyCount} hasta listenize eklendi.` });
        this.imported.emit();
        // Eklenemeyen satır varsa düzeltilebilsin diye pencere açık kalır
        if (!result.errors.length) this.visible = false;
      },
      error: err => { this.fail(err, 'Hastalar eklenemedi, biraz sonra tekrar deneyin.'); this.saving = false; }
    });
  }

  private fail(err: any, fallback: string) {
    // Tarayıcı, seçildikten sonra Excel'de değiştirilen dosyayı gönderemez ve bunu bağlantı hatası gibi bildirir
    this.error = err?.status === 0
      ? 'Dosya gönderilemedi. İnternet bağlantınızı kontrol edin; dosyayı az önce değiştirdiyseniz yeniden seçin.'
      : getErrorMessage(err, fallback);
  }
}
