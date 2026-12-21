import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';

// Sunucudaki PlannerEventType ile birebir aynı değerler
export enum PlannerEventType {
  Not = 1,
  Toplanti = 2,
  Gorev = 3,
  Hatirlatma = 4
}

export interface PlannerEvent {
  id: string;
  title: string;
  description?: string | null;
  type: PlannerEventType;
  start: string;      // Türkiye yerel saati, ör. "2026-12-22T10:30:00"
  end: string;        // Tüm gün kayıtlarında son günün ertesi 00:00 (bitiş hariç)
  allDay: boolean;
  isCompleted: boolean;
}

export type PlannerEventPayload = Omit<PlannerEvent, 'id'>;

@Injectable({ providedIn: 'root' })
export class PlannerService {
  private apiUrl = environment.apiUrl + 'planner';

  constructor(private http: HttpClient) {}

  getEvents(from: string, to: string): Observable<PlannerEvent[]> {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get<{ events: PlannerEvent[] }>(`${this.apiUrl}/events`, { params }).pipe(map(r => r.events || []));
  }

  getOpenTasks(): Observable<PlannerEvent[]> {
    return this.http.get<{ events: PlannerEvent[] }>(`${this.apiUrl}/tasks/open`).pipe(map(r => r.events || []));
  }

  create(payload: PlannerEventPayload): Observable<string> {
    return this.http.post<string>(`${this.apiUrl}/events`, payload);
  }

  update(id: string, payload: PlannerEventPayload): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/events/${id}`, { id, ...payload });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/events/${id}`);
  }
}

// Date nesnesini sunucunun beklediği yerel saat metnine çevirir (saat dilimi eki olmadan)
export function toLocalIso(d: Date): string {
  const p = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00`;
}
