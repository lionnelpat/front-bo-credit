import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '@/environments/environment';
import { CreditCatalogue, SyncResult, ApiResponse, PagedResponse } from '../../../features/credits/models/credit.model';

@Injectable({ providedIn: 'root' })
export class CreditsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/credits`;

  synchroniser(): Observable<SyncResult> {
    return this.http
      .post<ApiResponse<SyncResult>>(`${this.baseUrl}/synchronisation`, {})
      .pipe(map((res) => res.data));
  }

  getCatalogue(q?: string): Observable<CreditCatalogue[]> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    return this.http
      .get<ApiResponse<PagedResponse<CreditCatalogue> | CreditCatalogue[]>>(this.baseUrl, { params })
      .pipe(
        map((res) => {
          const data = res.data;
          // Le backend peut retourner un tableau direct ou une PagedResponse
          if (Array.isArray(data)) return data;
          if (data && 'content' in data) return (data as PagedResponse<CreditCatalogue>).content;
          return [];
        }),
      );
  }
}
