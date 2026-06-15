import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '@/environments/environment';
import {
  CreditConfig,
  CreditConfigListItem,
  CreditConfigCreatePayload,
  CreditConfigParametragePayload,
  CreditConfigSearchParams,
  StatutCredit,
  ApiResponse,
  PagedResponse,
} from '../../../features/credits/models/credit.model';

@Injectable({ providedIn: 'root' })
export class CreditConfigsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/credit-configs`;

  search(params: CreditConfigSearchParams): Observable<PagedResponse<CreditConfigListItem>> {
    let httpParams = new HttpParams();
    if (params.q)            httpParams = httpParams.set('q', params.q);
    if (params.codePays)     httpParams = httpParams.set('codePays', params.codePays);
    if (params.typeCreditId) httpParams = httpParams.set('typeCreditId', params.typeCreditId);
    if (params.statut != null) httpParams = httpParams.set('statut', params.statut);
    if (params.page != null) httpParams = httpParams.set('page', String(params.page));
    if (params.size != null) httpParams = httpParams.set('size', String(params.size));
    return this.http
      .get<ApiResponse<PagedResponse<CreditConfigListItem>>>(this.baseUrl, { params: httpParams })
      .pipe(map((res) => res.data));
  }

  getById(id: string): Observable<CreditConfig> {
    return this.http
      .get<ApiResponse<CreditConfig>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: CreditConfigCreatePayload): Observable<CreditConfig> {
    return this.http
      .post<ApiResponse<CreditConfig>>(this.baseUrl, payload)
      .pipe(map((res) => res.data));
  }

  parametrer(id: string, payload: CreditConfigParametragePayload): Observable<CreditConfig> {
    return this.http
      .put<ApiResponse<CreditConfig>>(`${this.baseUrl}/${id}/parametrage`, payload)
      .pipe(map((res) => res.data));
  }

  changerStatut(id: string, statut: StatutCredit): Observable<CreditConfig> {
    const params = new HttpParams().set('statut', statut);
    return this.http
      .patch<ApiResponse<CreditConfig>>(`${this.baseUrl}/${id}/statut`, null, { params })
      .pipe(map((res) => res.data));
  }
}
