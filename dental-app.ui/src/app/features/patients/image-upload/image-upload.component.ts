import { Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';

import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { ButtonModule } from 'primeng/button';

import { TreatmentImageService } from '../services/treatment-image.service';
import { TreatmentImageType, UPLOAD_IMAGE_TYPES } from '../../../core/models/treatment-image';
import { getErrorMessage } from '../../../core/utils/http-error';
import { toLocalDate } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { PhoneDateComponent } from '../../../shared/phone-date/phone-date.component';

const MAX_FILE_BYTES = 20 * 1024 * 1024;

@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, CalendarModule, InputTextareaModule, ButtonModule, PhoneDateComponent],
  templateUrl: './image-upload.component.html',
  styleUrl: './image-upload.component.scss'
})
export class ImageUploadComponent implements OnDestroy {
  
  @Input() patientId!: string;
  /** Bir fotoğraf yüklendi (açan ekran listesini yenilesin) */
  @Output() uploaded = new EventEmitter<TreatmentImageType>();
  /** Yüklemeden sonra seçili dosyayı temizlemek için */
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  selectedAngle: TreatmentImageType = TreatmentImageType.Intraoral;
  recordDate: Date | null = new Date();
  notes: string = '';
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  uploading = false;
  readonly today = new Date();
  readonly isPhone = mediaQuery(PHONE_QUERY);

  angleTypes = UPLOAD_IMAGE_TYPES;

  constructor(
    private imageService: TreatmentImageService,
    private messageService: MessageService
  ) {}

  onFileChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    if (file && file.size > MAX_FILE_BYTES) {
      this.messageService.add({ severity: 'warn', summary: 'Fotoğraf çok büyük', detail: 'En fazla 20 MB olabilir. Daha küçük bir fotoğraf seçin.' });
      (event.target as HTMLInputElement).value = '';
      return;
    }
    this.setFile(file);
  }

  private setFile(file: File | null) {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.selectedFile = file;
    this.previewUrl = file ? URL.createObjectURL(file) : null;
  }

  ngOnDestroy() {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
  }

  upload() {
    if (this.uploading) return;
    if (!this.selectedFile || !this.patientId) {
      this.messageService.add({ severity: 'warn', summary: 'Fotoğraf seçilmedi', detail: 'Yüklemek için önce bir fotoğraf seçin.' });
      return;
    }

    const formData = new FormData();
    
    // Alan adları sunucudaki yükleme isteğiyle birebir aynı olmalı
    formData.append('PatientId', this.patientId);
    formData.append('File', this.selectedFile);
    formData.append('Type', this.selectedAngle.toString());
    formData.append('RecordDate', toLocalDate(this.recordDate ?? this.today));

    if (this.notes) {
      formData.append('Notes', this.notes);
    }

    this.uploading = true;
    this.imageService.uploadPatientImage(formData).subscribe({
      next: () => {
        // Pencere açık kalır; aynı hastaya başka açıdan fotoğraf da yüklenebilir
        this.messageService.add({ severity: 'success', summary: 'Fotoğraf yüklendi', detail: 'Başka bir fotoğraf da yükleyebilirsiniz.' });
        this.uploading = false;
        this.uploaded.emit(this.selectedAngle);
        this.resetForm();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Fotoğraf yüklenemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.'), life: 6000 });
        this.uploading = false;
      }
    });
  }

  resetForm() {
    this.setFile(null);
    this.notes = '';
    this.recordDate = new Date();
    if (this.fileInput) this.fileInput.nativeElement.value = '';
  }
}