import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ManagedSupervisor } from '../../../core/models/supervisor';

/** Danışman hocaların yönetimi. Hasta formundaki seçenekler SupervisorService'ten gelir. */
@Injectable({ providedIn: 'root' })
export class ManagedSupervisorService {
  private readonly apiUrl = environment.apiUrl + 'admin/supervisors';

  constructor(private http: HttpClient) {}

  /** Pasifler dahil hepsi */
  getAll(): Observable<ManagedSupervisor[]> {
    return this.http.get<{ supervisors: ManagedSupervisor[] }>(this.apiUrl).pipe(map(r => r.supervisors ?? []));
  }

  create(fullName: string): Observable<string> {
    return this.http.post<string>(this.apiUrl, { fullName });
  }

  rename(id: string, fullName: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, { fullName });
  }

  setActive(id: string, isActive: boolean): Observable<void> {
    return isActive
      ? this.http.put<void>(`${this.apiUrl}/${id}/activate`, {})
      : this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
