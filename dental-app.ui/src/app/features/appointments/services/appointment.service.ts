import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Appointment, AppointmentCreate, AppointmentStatus, AppointmentStatusChange } from '../../../core/models/appointment';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly apiUrl = environment.apiUrl + 'appointments';

  constructor(private http: HttpClient) {}

  getAll(): Observable<Appointment[]> {
    return this.http.get<{ appointments: Appointment[] }>(this.apiUrl).pipe(map(r => r.appointments ?? []));
  }

  create(payload: AppointmentCreate): Observable<string> {
    return this.http.post<string>(this.apiUrl, payload);
  }

  /** Planlanan randevuyu tamamlandı, iptal veya gelmedi olarak kapatır */
  changeStatus(status: AppointmentStatus.Completed | AppointmentStatus.Cancelled | AppointmentStatus.NoShow, change: AppointmentStatusChange): Observable<void> {
    const action = {
      [AppointmentStatus.Completed]: 'complete',
      [AppointmentStatus.Cancelled]: 'cancel',
      [AppointmentStatus.NoShow]: 'didntcome'
    }[status];
    return this.http.put<void>(`${this.apiUrl}/${change.id}/${action}`, change);
  }

  /** Randevunun sadece tarih ve saatini değiştirir. date: Türkiye yerel saati, ör. "2026-12-22T10:30:00" */
  reschedule(id: string, date: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/reschedule`, { id, date });
  }
}
