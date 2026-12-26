import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CompletedAppointment, PatientCategoryGroup, PatientDetail, PatientList } from '../../../core/models/patients/patientList';
import { PatientCreate } from '../../../core/models/patients/patientCreate';
import { ImportSupervisor, PatientImportResult } from '../../../core/models/patients/patientImport';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly apiUrl = environment.apiUrl + 'patients';

  constructor(private http: HttpClient) {}

  getAll(): Observable<PatientList[]> {
    return this.http.get<{ patients: PatientList[] }>(this.apiUrl).pipe(map(r => r.patients ?? []));
  }

  getDetail(patientId: string): Observable<PatientDetail> {
    return this.http.get<{ patient: PatientDetail }>(`${this.apiUrl}/${patientId}/detail`).pipe(map(r => r.patient));
  }

  /** Hastanın tamamlanmış randevuları (işlem geçmişi) */
  getCompletedAppointments(patientId: string): Observable<CompletedAppointment[]> {
    return this.http.get<{ completedAppointments: CompletedAppointment[] }>(`${this.apiUrl}/${patientId}/completed-appointments`)
      .pipe(map(r => r.completedAppointments ?? []));
  }

  getGroupedCategories(): Observable<PatientCategoryGroup[]> {
    return this.http.get<{ categories: PatientCategoryGroup[] }>(`${this.apiUrl}/categories/grouped`).pipe(map(r => r.categories ?? []));
  }

  /** Yeni hastanın kimliğini döner */
  create(payload: PatientCreate): Observable<string> {
    return this.http.post<string>(this.apiUrl, payload);
  }

  update(patientId: string, payload: PatientCreate): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${patientId}`, payload);
  }

  delete(patientId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${patientId}`);
  }

  /** Toplu ekleme için doldurulacak boş Excel dosyası */
  getImportTemplate(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/import-template`, { responseType: 'blob' });
  }

  /** Doldurulmuş Excel dosyasını kaydetmeden kontrol eder */
  checkImport(file: File): Observable<PatientImportResult> {
    return this.sendImport(file, false, []);
  }

  /** Dosyadaki hatasız hastaları, hoca adları için seçilen danışmanlarla ekler */
  saveImport(file: File, supervisors: ImportSupervisor[]): Observable<PatientImportResult> {
    return this.sendImport(file, true, supervisors);
  }

  private sendImport(file: File, save: boolean, supervisors: ImportSupervisor[]): Observable<PatientImportResult> {
    // Alan adları sunucudaki istekle birebir aynı olmalı
    const form = new FormData();
    form.append('File', file);
    form.append('Save', String(save));
    form.append('SupervisorChoices', JSON.stringify(Object.fromEntries(supervisors.map(s => [s.name, s.supervisorId]))));
    return this.http.post<PatientImportResult>(`${this.apiUrl}/import`, form);
  }
}
