import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Supervisor } from '../../../core/models/supervisor';

@Injectable({ providedIn: 'root' })
export class SupervisorService {
  private readonly apiUrl = environment.apiUrl + 'supervisors';

  constructor(private http: HttpClient) {}

  getAll(): Observable<Supervisor[]> {
    return this.http.get<{ supervisors: Supervisor[] }>(this.apiUrl).pipe(map(r => r.supervisors ?? []));
  }
}
