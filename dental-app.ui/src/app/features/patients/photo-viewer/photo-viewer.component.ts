import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';
import { ZoomDirective } from '../../../shared/zoom.directive';

export interface ViewerPhoto {
  /** Alttaki düğmede: "Önce", "Sonra" */
  side: string;
  /** Üstte: çekildiği gün */
  date: string;
  url: string;
}

/** Telefonda ve tablette fotoğrafı tam ekranda gösterir; büyütülür, yana kaydırınca öteki fotoğrafa geçilir */
@Component({
  selector: 'app-photo-viewer',
  standalone: true,
  imports: [CommonModule, SHEET_DIALOG, ZoomDirective],
  template: `
    <p-dialog [(visible)]="visible" [header]="photo ? photo.side + ', ' + photo.date : ''" [modal]="true" [draggable]="false" [resizable]="false"
              styleClass="ol-photo-dialog">
      <div class="stage" [olZoom]="photo" (olMove)="show(index + $event)" (olDismiss)="visible = false">
        <img *ngIf="photo" [src]="photo.url" [alt]="photo.side + ', ' + photo.date" draggable="false" />
      </div>
      <div class="ol-segmented" *ngIf="photos.length > 1" role="group" aria-label="Fotoğraf">
        <button *ngFor="let p of photos; index as i" type="button" [attr.aria-pressed]="i === index" (click)="show(i)">{{ p.side }}</button>
      </div>
    </p-dialog>
  `,
  styleUrl: './photo-viewer.component.scss'
})
export class PhotoViewerComponent {
  visible = false;
  photos: ViewerPhoto[] = [];
  index = 0;

  get photo(): ViewerPhoto | undefined {
    return this.photos[this.index];
  }

  open(photos: ViewerPhoto[], index: number) {
    this.photos = photos;
    this.index = index;
    this.visible = true;
  }

  show(index: number) {
    if (this.photos[index]) this.index = index;
  }
}
