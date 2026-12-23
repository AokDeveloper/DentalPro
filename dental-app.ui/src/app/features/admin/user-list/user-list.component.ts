import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';

import { AuthService } from '../../../core/auth/auth.service';
import { ManagedUser, ManagedUsers } from '../../../core/models/managed-user';
import { callLink } from '../../../core/utils/phone';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';
import { PasswordResetComponent } from '../password-reset/password-reset.component';
import { RegistrationFormComponent } from '../registration-form/registration-form.component';
import { AdminSectionComponent } from '../section/section.component';
import { ManagedUserService } from '../services/managed-user.service';

interface ActiveUserRow extends ManagedUser {
  actions: RowAction[];
}

/** Yönetici Paneli bölümü: kaydı tamamlanmayı bekleyen ve aktif kullanıcılar */
@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, ButtonModule, PasswordResetComponent, RegistrationFormComponent, RowActionsComponent, AdminSectionComponent],
  templateUrl: './user-list.component.html',
  styleUrls: ['../section/section-list.scss', './user-list.component.scss']
})
export class UserListComponent implements OnInit {

  /** İlk yükleme bitene kadar null */
  users: ManagedUsers | null = null;
  activeRows: ActiveUserRow[] = [];
  readonly callLink = callLink;
  loadError = false;

  /** Doktor bilgileri ya da yeni şifre formu açık olan kullanıcı, ikisinden aynı anda en fazla biri açıktır */
  editing: string | null = null;
  resetting: string | null = null;

  readonly currentUserId = this.authService.getUserId();

  constructor(private userService: ManagedUserService, private authService: AuthService, private messageService: MessageService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loadError = false;
    this.userService.getAll().subscribe({
      next: users => {
        this.users = users;
        this.activeRows = users.active.map(user => ({
          ...user,
          actions: [{ label: 'Bilgileri düzenle', icon: 'pi pi-pencil', command: () => this.openRegistration(user) }]
        }));
      },
      error: () => this.loadError = true
    });
  }

  trackById(_: number, user: ManagedUser): string {
    return user.id;
  }

  openRegistration(user: ManagedUser) {
    this.editing = user.id;
    this.resetting = null;
  }

  openPasswordReset(user: ManagedUser) {
    this.resetting = user.id;
    this.editing = null;
  }

  onPasswordReset(user: ManagedUser) {
    this.resetting = null;
    this.messageService.add({ severity: 'success', summary: 'Şifre sıfırlandı', detail: `${user.email} yeni şifreyle giriş yapabilir. Şifreyi kendisine iletin.`, life: 6000 });
  }

  onCompleted(user: ManagedUser) {
    const wasPending = this.users!.pending.includes(user);
    this.messageService.add(wasPending
      ? { severity: 'success', summary: 'Kullanıcı aktif edildi', detail: `${user.email} artık giriş yapabilir.` }
      : user.doctor
        ? { severity: 'success', summary: 'Bilgiler güncellendi', detail: user.email }
        // Doktor bilgisi oturum açılırken okunur
        : { severity: 'success', summary: 'Doktor kaydı eklendi', detail: `${user.email} çıkıp yeniden girince hasta ve randevularını görür.`, life: 6000 });
    this.editing = null;
    this.load();
  }
}
