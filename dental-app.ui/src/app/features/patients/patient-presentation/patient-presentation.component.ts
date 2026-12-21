import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { DropdownModule } from 'primeng/dropdown';
import { ImageModule } from 'primeng/image';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';

import { TreatmentImageService } from '../services/treatment-image.service';
import { PRESENTATION_IMAGE_TYPES, TreatmentImage, TreatmentImageType } from '../../../core/models/treatment-image';
import { getErrorMessage } from '../../../core/utils/http-error';

@Component({
  selector: 'app-patient-presentation',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, ImageModule, CardModule, ButtonModule, DialogModule, ConfirmDialogModule, ToastModule],
  providers: [ConfirmationService, MessageService],
  templateUrl: './patient-presentation.component.html',
  styleUrls: ['./patient-presentation.component.scss']
})
export class PatientPresentationComponent implements OnInit {
  
  patientId: string = '';
  patientFullName: string = 'Hasta Klinik Sunumu'; 
  
  allImages: TreatmentImage[] = [];

  angleTypes = PRESENTATION_IMAGE_TYPES;
  selectedAngle: TreatmentImageType = TreatmentImageType.Intraoral;

  dateOptions: { label: string, value: TreatmentImage }[] = [];
  leftSelectedImage: TreatmentImage | null = null;
  rightSelectedImage: TreatmentImage | null = null;

  sliderValue: number = 50; 
  sliderDialogVisible: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private imageService: TreatmentImageService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.patientId = params['id'];
      if (this.patientId) {
        this.fetchImages();
      }
    });
  }

  fetchImages() {
    this.imageService.getPatientImages(this.patientId).subscribe({
      next: images => {
        this.allImages = images;
        this.filterByAngle();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Hata', detail: 'Fotoğraflar yüklenemedi.' });
      }
    });
  }

  filterByAngle() {
    if (!this.allImages || this.allImages.length === 0) {
        this.dateOptions = [];
        this.leftSelectedImage = null;
        this.rightSelectedImage = null;
        return;
    }

    const filtered = this.allImages.filter(img => img.type === this.selectedAngle);
    
    filtered.sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime());

    this.dateOptions = filtered.map(img => ({
      label: new Date(img.recordDate).toLocaleDateString('tr-TR'),
      value: img
    }));

    if (this.dateOptions.length >= 2) {
        this.leftSelectedImage = this.dateOptions[this.dateOptions.length - 1].value; 
        this.rightSelectedImage = this.dateOptions[0].value; 
    } else if (this.dateOptions.length === 1) {
        this.leftSelectedImage = this.dateOptions[0].value;
        this.rightSelectedImage = null;
    } else {
        this.leftSelectedImage = null;
        this.rightSelectedImage = null;
    }
  }

  deleteImage(image: TreatmentImage | null) {
    if (!image) return;
    const date = new Date(image.recordDate).toLocaleDateString('tr-TR');
    this.confirmationService.confirm({
      header: 'Fotoğrafı Sil',
      icon: 'pi pi-exclamation-triangle',
      message: `${date} tarihli fotoğraf kalıcı olarak silinecek. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?`,
      acceptLabel: 'Sil',
      rejectLabel: 'Vazgeç',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',
      accept: () => {
        this.imageService.deletePatientImage(image.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Silindi', detail: 'Fotoğraf silindi.' });
            this.fetchImages();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Hata', detail: getErrorMessage(err, 'Fotoğraf silinemedi.') });
          }
        });
      }
    });
  }

  openSliderDialog() {
    if (this.leftSelectedImage && this.rightSelectedImage) {
      this.sliderValue = 50;
      this.sliderDialogVisible = true;
    }
  }
}