import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

import { getErrorMessage } from '../../../core/utils/http-error';

/**
 * Listenin içinde ad yazma satırı: Enter kaydeder, Esc kapatır, hata alanın altında görünür.
 * keepOpen verilirse kayıttan sonra boşalıp açık kalır, art arda ekleme yapılabilir.
 */
@Component({
  selector: 'app-name-editor',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, InputTextModule],
  template: `
    <form (ngSubmit)="submit()" (keydown.escape)="close()" novalidate>
      <input #input pInputText type="text" name="name" [(ngModel)]="name" (ngModelChange)="error = null" [attr.aria-label]="label" [placeholder]="placeholder || label"
             maxlength="100" autocomplete="off" enterkeyhint="done" [class.ng-invalid]="error" [class.ng-dirty]="error" />
      <button pButton type="submit" class="ol-btn-ink" [label]="value ? 'Kaydet' : 'Ekle'" [loading]="saving"></button>
      <button pButton type="button" class="p-button-text p-button-secondary" [label]="added ? 'Bitti' : 'Vazgeç'" [disabled]="saving" (click)="close()"></button>
    </form>
    <small class="ol-field-error" role="alert" *ngIf="error">{{ error }}</small>
    <small class="ol-hint" role="status" *ngIf="added && !error">“{{ added }}” eklendi. Sıradakini yazabilirsiniz.</small>
  `,
  styles: [`
    :host { display: block; }
    form { display: flex; flex-wrap: wrap; gap: .5rem; }
    input { flex: 1 1 14rem; min-width: 0; }
    small { display: block; margin-top: .35rem; }
    @media (max-width: 575.98px) { input { flex-basis: 100%; } }
  `]
})
export class NameEditorComponent implements OnInit, AfterViewInit {
  /** Alanın adı, ör. "Yeni alt kategorinin adı" */
  @Input({ required: true }) label!: string;
  /** Verilmezse alanın adı yazar */
  @Input() placeholder = '';
  /** Ad değiştirirken şimdiki ad */
  @Input() value = '';
  @Input() keepOpen = false;
  @Input({ required: true }) save!: (name: string) => Observable<unknown>;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('input') input!: ElementRef<HTMLInputElement>;

  name = '';
  saving = false;
  error: string | null = null;
  /** Bu satırdan en son eklenen ad */
  added: string | null = null;

  ngOnInit() {
    this.name = this.value;
  }

  ngAfterViewInit() {
    this.input.nativeElement.focus();
  }

  close() {
    if (!this.saving) this.closed.emit();
  }

  submit() {
    const name = this.name.trim();
    if (this.saving) return;
    if (!name) {
      this.error = 'Bir ad yazın.';
      return;
    }
    if (name === this.value) {
      this.closed.emit();
      return;
    }

    this.saving = true;
    this.save(name).subscribe({
      next: () => {
        this.saving = false;
        if (!this.keepOpen) {
          this.closed.emit();
          return;
        }
        this.added = name;
        this.name = '';
        this.input.nativeElement.focus();
      },
      error: err => {
        this.saving = false;
        this.error = getErrorMessage(err, 'Kaydedilemedi, biraz sonra tekrar deneyin.');
        this.input.nativeElement.focus();
      }
    });
  }
}
