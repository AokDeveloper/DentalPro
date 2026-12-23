import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { MOBILE_DEVICE } from '../utils/media';

export interface MyProfile {
  fullName: string;
  email: string;
  doctorFullName: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Adres ortam dosyasından gelir (geliştirme: https://localhost:7025/api/, yayın: /api/)
  private apiUrl = environment.apiUrl + 'auth';

  constructor(private http: HttpClient, private router: Router) { }

  login(credentials: any): Observable<any> {
    // Oturum telefonda ve tablette 12 saat, bilgisayarda 30 dakika açık kalır (süreyi sunucu belirler)
    return this.http.post<any>(`${this.apiUrl}/login`, { ...credentials, onPhone: MOBILE_DEVICE }).pipe(
      tap(response => {
        // 1. Backend'den token başarıyla geldiyse
        if (response && response.token) {
          
          // Token'ı tarayıcı hafızasına kaydet
          localStorage.setItem('token', response.token);
          
          // 2. Token içindeki 'DoctorId' bilgisini kaydet
          const payload = this.decodeTokenPayload(response.token);
          if (payload?.DoctorId) {
            localStorage.setItem('doctorId', payload.DoctorId);
          } else {
            console.warn('Token içinde doktor bilgisi bulunamadı.');
          }
        }
      })
    );
  }

  // Yeni kullanıcı kaydı. Yönetici onay verene kadar bu hesapla giriş yapılamaz.
  register(account: { fullName: string; email: string; password: string }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/register`, account);
  }

 logout() {
  // 1. Hafızayı tamamen temizle
  localStorage.removeItem('token');
  localStorage.removeItem('doctorId');
  
  // 2. Kullanıcıyı giriş sayfasına yönlendir
  this.router.navigate(['/login']);
}

  // Token içindeki "FullName" bilgisini döner (üst barda gösterilir)
  getFullName(): string {
    const token = localStorage.getItem('token');
    if (!token) return '';
    return this.decodeTokenPayload(token)?.FullName || '';
  }

  /** Oturumu açık olan kullanıcının kimliği */
  getUserId(): string | null {
    const token = localStorage.getItem('token');
    return token && this.decodeTokenPayload(token)?.sub;
  }

  /** Yönetici Paneli'ni yalnızca admin görür. Asıl denetim sunucudadır (AdminGroup). */
  isAdmin(): boolean {
    const token = localStorage.getItem('token');
    // Tek rol düz metin, birden çok rol liste olarak gelir
    return !!token && [this.decodeTokenPayload(token)?.role].flat().includes('admin');
  }

  // JWT base64url kodludur ve Türkçe karakterler için UTF-8 olarak çözülmelidir
  // (düz atob '-' ve '_' karakterlerinde hata verir)
  private decodeTokenPayload(token: string): any {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return null;
    }
  }

  // Giriş yapan kullanıcı kendi şifresini değiştirir; eski şifre yanlışsa sunucu 400 döner
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/change-password`, { currentPassword, newPassword });
  }

  // Giriş yapan kullanıcının profil bilgileri (ad, e-posta, doktor kaydı)
  getMyProfile(): Observable<MyProfile> {
    return this.http.get<MyProfile>(`${this.apiUrl}/me`);
  }

  getCurrentDoctorId(): string | null {
    // Randevu kaydederken veya sorgularken bu metodu çağıracağız
    return localStorage.getItem('doctorId');
  }

  isAuthenticated(): boolean {
    // Token var ve süresi dolmamışsa true döner (AuthGuard için).
    // Süresi dolmuş token ile ekranlar açılıp ardından girişe atılmasın diye burada kontrol edilir.
    const token = localStorage.getItem('token');
    if (!token) return false;
    const exp = this.decodeTokenPayload(token)?.exp;
    if (exp && Date.now() >= exp * 1000) {
      localStorage.removeItem('token');
      localStorage.removeItem('doctorId');
      return false;
    }
    return true;
  }
}