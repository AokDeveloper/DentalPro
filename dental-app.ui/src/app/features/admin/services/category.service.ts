import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Category } from '../../../core/models/patients/category';

/** Etiket kategorilerinin yönetimi. Hasta formundaki seçenekler PatientService.getGroupedCategories'ten gelir. */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly apiUrl = environment.apiUrl + 'admin/patient-categories';

  constructor(private http: HttpClient) {}

  /** Pasifler dahil hepsi */
  getAll(): Observable<Category[]> {
    return this.http.get<{ categories: Category[] }>(this.apiUrl).pipe(map(r => r.categories ?? []));
  }

  /** parentId verilirse o kategorinin altına ekler. Yeni kaydın kimliğini döner. */
  create(name: string, parentId: string | null = null): Observable<string> {
    return this.http.post<string>(this.apiUrl, { name, parentId });
  }

  rename(id: string, name: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, { name });
  }

  setActive(id: string, isActive: boolean): Observable<void> {
    return isActive
      ? this.http.put<void>(`${this.apiUrl}/${id}/activate`, {})
      : this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
