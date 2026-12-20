import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

export interface MyProfile {
  fullName: string;
  email: string;
  doctorFullName: string | null;
  patientCount: number;
  upcomingAppointmentCount: number;
  completedAppointmentCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Adres ortam dosyasından gelir (geliştirme: https://localhost:7025/api/, yayın: /api/)
  private apiUrl = environment.apiUrl + 'auth/login';

  constructor(private http: HttpClient, private router: Router) { }

  login(credentials: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, credentials).pipe(
      tap(response => {
        // 1. Backend'den token başarıyla geldiyse
        if (response && response.token) {
          
          // Token'ı tarayıcı hafızasına kaydet
          localStorage.setItem('token', response.token);
          
          // 2. JWT (JSON Web Token) Çözümleme İşlemi
          try {
            // Token 3 parçadan oluşur (Header.Payload.Signature). Bize ortadaki Payload lazım.
            const payloadBase64 = response.token.split('.')[1]; 
            const decodedJson = atob(payloadBase64); // Base64 şifresini çöz
            const decodedToken = JSON.parse(decodedJson); // JSON formatına çevir
            
            // Geliştirici olarak token'ın içinde ne var ne yok görelim (F12 Console'da yazar)
        

            // 3. C# tarafında eklediğimiz 'DoctorId' Claim'ini okuyup kaydedelim
            if (decodedToken.DoctorId) {
              localStorage.setItem('doctorId', decodedToken.DoctorId);
              console.log("Sisteme giriş yapan Doktor ID'si kaydedildi:", decodedToken.DoctorId);
            } else {
              console.warn("Token eşleşme hatası");
            }
            
          } catch (error) {
            console.error('Token çözümlenirken kritik bir hata oluştu:', error);
          }
        }
      })
    );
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
    try {
      // JWT base64url kodludur ve Türkçe karakterler için UTF-8 olarak çözülmelidir
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      return payload.FullName || '';
    } catch {
      return '';
    }
  }

  // Giriş yapan kullanıcının profil bilgileri (ad, e-posta, hasta ve randevu sayıları)
  getMyProfile(): Observable<MyProfile> {
    return this.http.get<MyProfile>(environment.apiUrl + 'auth/me');
  }

  getCurrentDoctorId(): string | null {
    // Randevu kaydederken veya sorgularken bu metodu çağıracağız
    return localStorage.getItem('doctorId');
  }

  isAuthenticated(): boolean {
    // İçeride bir token varsa true, yoksa false döner (AuthGuard için)
    return !!localStorage.getItem('token');
  }
}