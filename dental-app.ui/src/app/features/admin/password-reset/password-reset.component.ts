import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

import { ManagedUser } from '../../../core/models/managed-user';
import { getErrorMessage } from '../../../core/utils/http-error';
import { ManagedUserService } from '../services/managed-user.service';

/** Kullanıcı listesinin içinde açılan form: admin, şifresini unutan kullanıcıya yeni şifre yazar */
@Component({
  selector: 'app-password-reset',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, InputTextModule],
  template: `
    <form (ngSubmit)="submit()" (keydown.escape)="close()" novalidate [attr.aria-label]="user.email + ' için yeni şifre'">
      <label for="resetPassword">Yeni şifre</label>
      <!-- Kullanıcıya söyleneceği için açık yazılır; tarayıcı da admin'in kendi şifresi sanıp kaydetmez -->
      <input #input id="resetPassword" name="resetPassword" type="text" pInputText [(ngModel)]="password" (ngModelChange)="error = ''"
             autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done"
             [class.ng-invalid]="error" [class.ng-dirty]="error" />
      <button pButton type="submit" class="ol-btn-ink" label="Şifreyi sıfırla" [loading]="saving"></button>
      <button pButton type="button" class="p-button-text p-button-secondary" label="Vazgeç" [disabled]="saving" (click)="close()"></button>
      <small class="ol-field-error" role="alert" *ngIf="error; else hint">{{ error }}</small>
      <ng-template #hint><small class="ol-hint">En az 6 karakter. Eski şifresi geçersiz olur, yenisini kendisine siz iletin.</small></ng-template>
    </form>
  `,
  styles: [`
    :host { display: block; }
    form { display: flex; flex-wrap: wrap; gap: .4rem .5rem; }
    label, small { flex: 1 0 100%; }
    label { font-weight: 600; }
    input { flex: 1 1 14rem; min-width: 0; }
    @media (max-width: 575.98px) {
      input { flex-basis: 100%; }
      button { order: 1; margin-top: .35rem; }
    }
  `]
})
export class PasswordResetComponent implements AfterViewInit {
  @Input({ required: true }) user!: ManagedUser;
  @Output() completed = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  @ViewChild('input') input!: ElementRef<HTMLInputElement>;

  password = '';
  saving = false;
  error = '';

  constructor(private userService: ManagedUserService) {}

  ngAfterViewInit() {
    this.input.nativeElement.focus();
  }

  close() {
    if (!this.saving) this.closed.emit();
  }

  submit() {
    if (this.saving) return;
    // Baştaki ve sondaki boşluk ekranda fark edilmez, kullanıcıya iletilen şifre tutmaz
    const password = this.password.trim();
    if (password.length < 6) {
      this.showError('Şifre en az 6 karakter olmalı.');
      return;
    }

    this.saving = true;
    this.userService.resetPassword(this.user.id, password).subscribe({
      next: () => this.completed.emit(),
      error: err => {
        this.saving = false;
        this.showError(getErrorMessage(err, 'Şifre sıfırlanamadı, biraz sonra tekrar deneyin.'));
      }
    });
  }

  private showError(message: string) {
    this.error = message;
    this.input.nativeElement.focus();
  }
}
