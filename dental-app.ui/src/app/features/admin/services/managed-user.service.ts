import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DoctorDetails, ManagedUsers } from '../../../core/models/managed-user';

/** Kullanıcıların yönetimi. Kayıt olma ve giriş AuthService'tedir. */
@Injectable({ providedIn: 'root' })
export class ManagedUserService {
  private readonly apiUrl = environment.apiUrl + 'admin/users';

  constructor(private http: HttpClient) {}

  getAll(): Observable<ManagedUsers> {
    return this.http.get<ManagedUsers>(this.apiUrl);
  }

  /** Doktor kaydını açıp kullanıcıya bağlar ve giriş yapmasına izin verir */
  completeRegistration(id: string, doctor: DoctorDetails): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/activate`, doctor);
  }

  /** Şifresini unutan kullanıcıya yeni şifre verir, eskisi geçersiz olur */
  resetPassword(id: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/password`, { newPassword });
  }
}
