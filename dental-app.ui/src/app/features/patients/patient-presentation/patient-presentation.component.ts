import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { DropdownModule } from 'primeng/dropdown';
import { ImageModule } from 'primeng/image';
import { ButtonModule } from 'primeng/button';
import { ConfirmationService, MessageService } from 'primeng/api';

import { TreatmentImageService } from '../services/treatment-image.service';
import { PatientService } from '../services/patient.service';
import { PRESENTATION_IMAGE_TYPES, TreatmentImage, TreatmentImageType } from '../../../core/models/treatment-image';
import { getErrorMessage } from '../../../core/utils/http-error';
import { dangerConfirmation } from '../../../shared/confirm';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { CompareSliderComponent } from '../compare-slider/compare-slider.component';
import { PhotoViewerComponent } from '../photo-viewer/photo-viewer.component';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';
import { mediaQuery, PHONE_QUERY, TOUCH_QUERY } from '../../../core/utils/media';

type CompareMode = 'side' | 'slider';

/** Açı seçiminde kısa adlar */
const SHORT_LABELS: Record<number, string> = {
  [TreatmentImageType.Intraoral]: 'Ağız içi',
  [TreatmentImageType.Extraoral]: 'Ağız dışı',
  [TreatmentImageType.XRay]: 'Röntgen',
  [TreatmentImageType.Cephalometric]: 'Sefalometrik'
};

@Component({
  selector: 'app-patient-presentation',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, DropdownModule, ImageModule, ButtonModule, SHEET_DIALOG,
    PageHeaderComponent, EmptyStateComponent, LoadErrorComponent, ImageUploadComponent, CompareSliderComponent, PhotoViewerComponent
  ],
  templateUrl: './patient-presentation.component.html',
  styleUrl: './patient-presentation.component.scss'
})
export class PatientPresentationComponent implements OnInit {

  readonly isPhone = mediaQuery(PHONE_QUERY);
  readonly isTouch = mediaQuery(TOUCH_QUERY);

  patientId = '';
  patientName = '';
  loading = true;
  loadError = false;
  /** Hasta silinmiş ya da başka bir doktorun, tekrar denemek işe yaramaz */
  patientMissing = false;

  allImages: TreatmentImage[] = [];

  /** Açılar ve her açıdaki fotoğraf sayısı */
  angles: { value: TreatmentImageType; label: string; count: number }[] = [];
  selectedAngle: TreatmentImageType = TreatmentImageType.Intraoral;

  /** Seçili açının fotoğrafları, en eski üstte */
  angleImages: TreatmentImage[] = [];
  dateOptions: { label: string; value: TreatmentImage }[] = [];
  before: TreatmentImage | null = null;
  after: TreatmentImage | null = null;

  mode: CompareMode = 'side';

  uploadDialogVisible = false;

  constructor(
    private route: ActivatedRoute,
    private imageService: TreatmentImageService,
    private patientService: PatientService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.patientId = params['id'];
      if (this.patientId) this.load();
    });
  }

  load() {
    this.patientService.getDetail(this.patientId).subscribe({
      next: p => this.patientName = `${p.firstName} ${p.lastName}`,
      error: () => this.patientName = ''
    });
    this.fetchImages();
  }

  fetchImages(focusAngle?: TreatmentImageType) {
    this.loading ||= this.loadError;
    this.loadError = false;
    this.imageService.getPatientImages(this.patientId).subscribe({
      next: images => {
        this.allImages = images;
        this.angles = PRESENTATION_IMAGE_TYPES.map(t => ({
          value: t.value,
          label: SHORT_LABELS[t.value] ?? t.label,
          count: images.filter(i => i.type === t.value).length
        }));
        // İlk açılışta fotoğrafı olan ilk açı; yüklemeden sonra yüklenen açı
        if (focusAngle && this.angles.some(a => a.value === focusAngle)) this.selectedAngle = focusAngle;
        else if (this.loading && !this.countOf(this.selectedAngle)) this.selectedAngle = this.angles.find(a => a.count)?.value ?? this.selectedAngle;
        this.loading = false;
        this.selectAngle(this.selectedAngle);
      },
      error: err => { this.patientMissing = err.status === 404; this.loadError = !this.patientMissing; this.loading = false; }
    });
  }

  private countOf(type: TreatmentImageType): number {
    return this.angles.find(a => a.value === type)?.count ?? 0;
  }

  get presentationCount(): number {
    return this.angles.reduce((sum, a) => sum + a.count, 0);
  }

  /** Açı değişince en eski fotoğraf "önce", en yenisi "sonra" seçilir */
  selectAngle(type: TreatmentImageType) {
    this.selectedAngle = type;
    this.angleImages = this.allImages
      .filter(img => img.type === type)
      .sort((a, b) => a.recordDate.localeCompare(b.recordDate) || a.createdOn.localeCompare(b.createdOn));
    this.dateOptions = this.angleImages.map(img => ({ label: this.dateLabel(img, this.monthStyle), value: img }));
    this.before = this.angleImages[0] ?? null;
    this.after = this.angleImages.length > 1 ? this.angleImages[this.angleImages.length - 1] : null;
    if (!this.after) this.mode = 'side';
  }

  /** Telefonda iki tarih yan yana sığsın diye ay kısa yazılır */
  get monthStyle(): 'long' | 'short' {
    return this.isPhone() ? 'short' : 'long';
  }

  dateLabel(img: TreatmentImage, month: 'long' | 'short' = 'long'): string {
    return new Date(img.recordDate + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month, year: 'numeric' });
  }

  /** İki tarih arasındaki süre: "1 yıl 3 ay", "5 ay", "12 gün" */
  get interval(): string {
    if (!this.before || !this.after) return '';
    const a = new Date(this.before.recordDate + 'T00:00:00');
    const b = new Date(this.after.recordDate + 'T00:00:00');
    if (b <= a) return '';
    let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) months--;
    if (months < 1) return `${Math.round((b.getTime() - a.getTime()) / 86400000)} gün`;
    const years = Math.floor(months / 12), rest = months % 12;
    return [years ? `${years} yıl` : '', rest ? `${rest} ay` : ''].filter(Boolean).join(' ');
  }

  get canCompare(): boolean {
    return !!this.before && !!this.after && this.before !== this.after;
  }

  setMode(mode: CompareMode) {
    if (mode === 'slider' && !this.canCompare) return;
    this.mode = mode;
  }

  /** Telefonda ve tablette dokunulan fotoğraf tam ekranda açılır, yana kaydırınca ötekine geçilir */
  openViewer(viewer: PhotoViewerComponent, image: TreatmentImage) {
    const shots = [{ side: 'Önce', image: this.before }, { side: 'Sonra', image: this.after }].flatMap(s => s.image ? [{ side: s.side, image: s.image }] : []);
    viewer.open(shots.map(s => ({ side: s.side, date: this.dateLabel(s.image), url: s.image.imageUrl })), shots.findIndex(s => s.image === image));
  }

  deleteImage(image: TreatmentImage | null) {
    if (!image) return;
    this.confirmationService.confirm(dangerConfirmation({
      header: 'Fotoğrafı sil',
      message: `${this.dateLabel(image)} tarihli fotoğraf kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
      acceptLabel: 'Fotoğrafı sil',
      accept: () => {
        this.imageService.deletePatientImage(image.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Fotoğraf silindi', detail: this.dateLabel(image) });
            this.fetchImages(this.selectedAngle);
          },
          error: err => {
            this.messageService.add({ severity: 'error', summary: 'Fotoğraf silinemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.') });
          }
        });
      }
    }));
  }

  /** Yükleme bitince pencere kapanır ve yeni fotoğrafın açısı gösterilir */
  onUploaded(type: TreatmentImageType) {
    this.uploadDialogVisible = false;
    this.fetchImages(type);
  }
}
