import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../core/auth/auth.service';
import { getErrorMessage, isUnreachable } from '../../../core/utils/http-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, InputTextModule, PasswordModule, ButtonModule],
  templateUrl: './login.component.html',
  styleUrl: '../auth-form.scss'
})
export class LoginComponent implements OnInit {
  loginModel = { email: '', password: '' };

  loading = false;
  submitted = false;
  /** Sunucudan dönen hata (yanlış bilgi, bağlantı yok) */
  error = '';
  /** Şifre doğru ama yönetici kaydı henüz onaylamadıysa sunucunun söylediği */
  pending = '';
  /** Oturum süresi dolduğu için giriş ekranına dönüldüyse */
  expired = false;

  private returnUrl = '/';
  private destroyRef = inject(DestroyRef);

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    // Oturum düşünce açık sayfanın "yüklenemedi" uyarıları giriş ekranında kalmasın
    this.messageService.clear();
    // Giriş ekranı açıkken adres değişirse (ör. başka bir sayfa bağlantısı) bileşen yeniden kurulmaz; bu yüzden izlenir
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.expired = params.has('expired');
      const returnUrl = params.get('returnUrl');
      // Yalnızca uygulama içi adreslere dönülür
      this.returnUrl = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') && !returnUrl.startsWith('/login') ? returnUrl : '/';
    });
    if (this.authService.isAuthenticated()) this.router.navigateByUrl(this.returnUrl);
  }

  missing(field: 'email' | 'password') {
    return this.submitted && !this.loginModel[field].trim();
  }

  onLogin() {
    this.submitted = true;
    this.error = '';
    this.pending = '';
    if (this.missing('email') || this.missing('password')) {
      setTimeout(() => document.querySelector<HTMLElement>(this.missing('email') ? '#email' : '#password')?.focus());
      return;
    }

    this.loading = true;
    this.authService.login({ email: this.loginModel.email.trim(), password: this.loginModel.password }).subscribe({
      next: () => this.router.navigateByUrl(this.returnUrl),
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.expired = false;
        if (err.status === 403 && err.error?.detail) {
          this.pending = err.error.detail;
          return;
        }
        this.error = isUnreachable(err)
          ? 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
          : getErrorMessage(err, 'Giriş yapılamadı, biraz sonra tekrar deneyin.');
      }
    });
  }
}
