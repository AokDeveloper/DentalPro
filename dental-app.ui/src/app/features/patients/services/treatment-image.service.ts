import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TreatmentImage } from '../../../core/models/treatment-image';

@Injectable({ providedIn: 'root' })
export class TreatmentImageService {
  private readonly apiUrl = environment.apiUrl + 'patients';

  constructor(private http: HttpClient) {}

  getPatientImages(patientId: string): Observable<TreatmentImage[]> {
    return this.http.get<{ images: TreatmentImage[] }>(`${this.apiUrl}/${patientId}/images`).pipe(map(r => r.images ?? []));
  }

  /** FormData alanları: PatientId, File, Type, RecordDate (yyyy-MM-dd), Notes */
  uploadPatientImage(formData: FormData): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/images`, formData);
  }

  /** Fotoğrafın kaydını ve dosyasını kalıcı olarak siler */
  deletePatientImage(imageId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/images/${imageId}`);
  }
}
