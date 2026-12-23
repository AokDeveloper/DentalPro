import { Component } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';

import { AuthService } from '../../../core/auth/auth.service';
import { getErrorMessage, isUnreachable } from '../../../core/utils/http-error';

/** Yeni kullanıcı kaydı. Açılan hesapla ancak Yönetici Paneli'nde kaydı tamamlandıktan sonra giriş yapılabilir. */
@Component({
  selector: 'app-register',
  standalone: true,
  imports: [NgIf, FormsModule, RouterLink, ButtonModule, InputTextModule, PasswordModule],
  templateUrl: './register.component.html',
  styleUrl: '../auth-form.scss'
})
export class RegisterComponent {
  model = { fullName: '', email: '', password: '', passwordRepeat: '' };

  loading = false;
  submitted = false;
  /** Sunucudan dönen hata (e-posta zaten kayıtlı, bağlantı yok) */
  error = '';
  /** Kayıt bitince formun yerinde görünen, bundan sonra ne olacağını söyleyen metin */
  doneMessage = '';

  constructor(private authService: AuthService) {}

  /** Alanın altındaki uyarı; "Kayıt ol"a basılana kadar gösterilmez */
  errorOf(field: keyof RegisterComponent['model']): string | null {
    if (!this.submitted) return null;
    const { fullName, email, password, passwordRepeat } = this.model;
    switch (field) {
      case 'fullName': return fullName.trim() ? null : 'Adınızı ve soyadınızı yazın.';
      case 'email': return email.trim() ? null : 'E-posta adresinizi yazın.';
      case 'password': return password.length >= 6 ? null : 'Şifre en az 6 karakter olmalı.';
      case 'passwordRepeat': return password === passwordRepeat ? null : 'Şifreler aynı değil.';
    }
  }

  onRegister() {
    if (this.loading) return;
    this.submitted = true;
    this.error = '';
    if (this.errorOf('fullName') || this.errorOf('email') || this.errorOf('password') || this.errorOf('passwordRepeat')) {
      setTimeout(() => document.querySelector('.ol-field-error')?.closest('.ol-field')?.querySelector<HTMLElement>('input')?.focus());
      return;
    }

    this.loading = true;
    const { fullName, email, password } = this.model;
    this.authService.register({ fullName: fullName.trim(), email: email.trim(), password }).subscribe({
      next: response => {
        this.doneMessage = response.message;
        // Form ekrandan kalkınca ekran okuyucu sonucu okusun
        setTimeout(() => document.querySelector('h1')?.focus());
      },
      error: err => {
        this.loading = false;
        this.error = isUnreachable(err)
          ? 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
          : getErrorMessage(err, 'Kayıt tamamlanamadı, birkaç dakika sonra tekrar deneyin.');
      }
    });
  }
}
