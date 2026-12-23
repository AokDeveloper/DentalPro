import { Component, ElementRef, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';

import { AuthService } from '../../../core/auth/auth.service';
import { getErrorMessage, isUnreachable } from '../../../core/utils/http-error';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';

/** Profil menüsünden açılan pencere: eski şifreyi sorar, yeni şifreyi iki kez yazdırıp değiştirir */
@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, SHEET_DIALOG, PasswordModule],
  templateUrl: './change-password.component.html'
})
export class ChangePasswordComponent {

  @Input() email = '';
  /** Pencere kapandı; bileşen kaldırılınca yazılan şifreler de silinir */
  @Output() closed = new EventEmitter<void>();

  visible = true;
  model = { currentPassword: '', newPassword: '', newPasswordRepeat: '' };

  saving = false;
  submitted = false;
  /** Sunucunun eski şifreyi reddetme nedeni, alan değişince silinir */
  rejected = '';
  /** Şifrelerle ilgisi olmayan hata (bağlantı yok, çok fazla deneme) */
  error = '';

  constructor(private authService: AuthService, private messageService: MessageService, private host: ElementRef<HTMLElement>) {}

  /** Alanın altındaki uyarı; "Şifreyi değiştir"e basılana kadar gösterilmez */
  errorOf(field: keyof ChangePasswordComponent['model']): string | null {
    if (!this.submitted) return null;
    const { currentPassword, newPassword, newPasswordRepeat } = this.model;
    switch (field) {
      case 'currentPassword': return currentPassword ? this.rejected : 'Eski şifrenizi yazın.';
      case 'newPassword':
        // Yalnızca boşluktan oluşan şifreyi sunucu da kabul etmez
        if (newPassword.length < 6 || !newPassword.trim()) return 'Şifre en az 6 karakter olmalı.';
        return newPassword === currentPassword ? 'Yeni şifre eskisinden farklı olmalı.' : null;
      case 'newPasswordRepeat': return newPassword === newPasswordRepeat ? null : 'Şifreler aynı değil.';
    }
  }

  focusFirstInput() {
    this.host.nativeElement.querySelector<HTMLElement>('.ol-field input')?.focus();
  }

  /** İstek sürerken kapanmaz, kullanıcı şifresinin değişip değişmediğini görsün */
  close() {
    if (!this.saving) this.visible = false;
  }

  submit() {
    if (this.saving) return;
    this.submitted = true;
    this.rejected = '';
    this.error = '';
    if (this.errorOf('currentPassword') || this.errorOf('newPassword') || this.errorOf('newPasswordRepeat')) {
      this.focusFirstError();
      return;
    }

    this.saving = true;
    this.authService.changePassword(this.model.currentPassword, this.model.newPassword).subscribe({
      next: () => {
        this.saving = false;
        this.close();
        this.messageService.add({ severity: 'success', summary: 'Şifreniz değiştirildi', detail: 'Bundan sonra yeni şifrenizle giriş yapın.' });
      },
      error: err => {
        this.saving = false;
        // Yeni şifrenin kuralları yukarıda denetlendiği için 400, eski şifrenin yanlış olduğunu bildirir
        if (err.status === 400) {
          this.rejected = getErrorMessage(err, 'Eski şifreniz yanlış.');
          this.focusFirstError();
          return;
        }
        this.error = isUnreachable(err)
          ? 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
          : getErrorMessage(err, 'Şifre değiştirilemedi, birkaç dakika sonra tekrar deneyin.');
      }
    });
  }

  private focusFirstError() {
    setTimeout(() => this.host.nativeElement.querySelector('.ol-field-error')?.closest('.ol-field')?.querySelector('input')?.focus());
  }
}
