import { Component, Input, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';

import { FileUpload, FileUploadModule } from 'primeng/fileupload';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';

import { TreatmentImageService } from '../services/treatment-image.service';
import { TreatmentImageType, UPLOAD_IMAGE_TYPES } from '../../../core/models/treatment-image';
import { getErrorMessage } from '../../../core/utils/http-error';
import { toLocalDate } from '../../../core/utils/date-time';

@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [CommonModule, FormsModule, FileUploadModule, DropdownModule, CalendarModule, InputTextareaModule, ButtonModule, ToastModule],
  providers: [MessageService],
  templateUrl: './image-upload.component.html'
})
export class ImageUploadComponent {
  
  @Input() patientId!: string; 
  /** Yüklemeden sonra seçili dosyayı temizlemek için */
  @ViewChild('fileUploadControl') fileUploadControl!: FileUpload;

  selectedAngle: TreatmentImageType = TreatmentImageType.Intraoral;
  recordDate: Date = new Date(); 
  notes: string = '';
  selectedFile: File | null = null;

  angleTypes = UPLOAD_IMAGE_TYPES;

  constructor(
    private imageService: TreatmentImageService,
    private messageService: MessageService
  ) {}

  onFileSelect(event: { files: File[] }) {
    this.selectedFile = event.files[0];
  }

  upload() {
    if (!this.selectedFile || !this.patientId) {
      this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Lütfen bir resim seçin.' });
      return;
    }

    const formData = new FormData();
    
    // Alan adları sunucudaki yükleme isteğiyle birebir aynı olmalı
    formData.append('PatientId', this.patientId);
    formData.append('File', this.selectedFile);
    formData.append('Type', this.selectedAngle.toString());
    formData.append('RecordDate', toLocalDate(this.recordDate));

    if (this.notes) {
      formData.append('Notes', this.notes);
    }

    this.imageService.uploadPatientImage(formData).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Başarılı', detail: 'Fotoğraf başarıyla eklendi!' });
        this.resetForm();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: getErrorMessage(err, 'Yükleme başarısız oldu.'), life: 6000 });
      }
    });
  }

  resetForm() {
    this.selectedFile = null;
    this.notes = '';
    this.recordDate = new Date();
    this.fileUploadControl?.clear();
  }
}