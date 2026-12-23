import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';

import { ManagedUser, ManagedUsers } from '../../../core/models/managed-user';
import { RegistrationFormComponent } from '../registration-form/registration-form.component';
import { AdminSectionComponent } from '../section/section.component';
import { ManagedUserService } from '../services/managed-user.service';

/** Yönetici Paneli bölümü: kaydı tamamlanmayı bekleyen ve aktif kullanıcılar */
@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, ButtonModule, RegistrationFormComponent, AdminSectionComponent],
  templateUrl: './user-list.component.html',
  styleUrls: ['../section/section-list.scss', './user-list.component.scss']
})
export class UserListComponent implements OnInit {

  /** İlk yükleme bitene kadar null */
  users: ManagedUsers | null = null;
  loadError = false;

  /** Doktor bilgileri formu açık olan kullanıcı, aynı anda en fazla biri */
  editing: string | null = null;

  constructor(private userService: ManagedUserService, private messageService: MessageService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loadError = false;
    this.userService.getAll().subscribe({
      next: users => this.users = users,
      error: () => this.loadError = true
    });
  }

  trackById(_: number, user: ManagedUser): string {
    return user.id;
  }

  onCompleted(user: ManagedUser) {
    const wasPending = this.users!.pending.includes(user);
    this.messageService.add(wasPending
      ? { severity: 'success', summary: 'Kullanıcı aktif edildi', detail: `${user.email} artık giriş yapabilir.` }
      // Doktor bilgisi oturum açılırken okunur
      : { severity: 'success', summary: 'Doktor kaydı eklendi', detail: `${user.email} çıkıp yeniden girince hasta ve randevularını görür.`, life: 6000 });
    this.editing = null;
    this.load();
  }
}
