import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { KeyFilterModule } from 'primeng/keyfilter';

import { DoctorDetails, ManagedUser } from '../../../core/models/managed-user';
import { getErrorMessage } from '../../../core/utils/http-error';
import { tcknError } from '../../../core/utils/text';
import { ManagedUserService } from '../services/managed-user.service';

/** Kullanıcı listesinin içinde açılan form: doktor bilgilerini alır, kullanıcıyı bu kayda bağlayıp aktif eder */
@Component({
  selector: 'app-registration-form',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, InputTextModule, KeyFilterModule],
  templateUrl: './registration-form.component.html',
  styles: [`
    :host { display: block; }
    .fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem .75rem; margin-bottom: 1rem; }
    .ol-inline-error { margin-bottom: 1rem; }
    @media (max-width: 575.98px) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `]
})
export class RegistrationFormComponent implements OnInit, AfterViewInit {
  @Input({ required: true }) user!: ManagedUser;
  @Input({ required: true }) submitLabel!: string;
  @Output() completed = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  @ViewChild('tckn') tcknInput!: ElementRef<HTMLInputElement>;

  doctor: DoctorDetails = { firstName: '', lastName: '', tckn: '' };
  submitted = false;
  saving = false;
  error: string | null = null;

  private userService = inject(ManagedUserService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);

  ngOnInit() {
    // Kayıt olurken tek alana yazılan adın son kelimesi soyad sayılır, yönetici düzeltebilir
    const words = this.user.fullName.trim().split(/\s+/);
    this.doctor.lastName = words.length > 1 ? words.pop()! : '';
    this.doctor.firstName = words.join(' ');
  }

  ngAfterViewInit() {
    this.tcknInput.nativeElement.focus();
  }

  /** Alanın altındaki uyarı; kaydet düğmesine basılana kadar gösterilmez */
  errorOf(field: keyof DoctorDetails): string | null {
    if (!this.submitted) return null;
    switch (field) {
      case 'firstName': return this.doctor.firstName.trim() ? null : 'Adı yazın.';
      case 'lastName': return this.doctor.lastName.trim() ? null : 'Soyadı yazın.';
      case 'tckn': return tcknError(this.doctor.tckn);
    }
  }

  close() {
    if (!this.saving) this.closed.emit();
  }

  submit() {
    if (this.saving) return;
    this.submitted = true;
    this.error = null;
    if (this.errorOf('firstName') || this.errorOf('lastName') || this.errorOf('tckn')) {
      setTimeout(() => this.host.nativeElement.querySelector('.ol-field-error')?.closest('.ol-field')?.querySelector('input')?.focus());
      return;
    }

    this.saving = true;
    this.userService.completeRegistration(this.user.id, this.doctor).subscribe({
      next: () => this.completed.emit(),
      error: err => {
        this.saving = false;
        this.error = getErrorMessage(err, 'Kaydedilemedi, biraz sonra tekrar deneyin.');
      }
    });
  }
}
