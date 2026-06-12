import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@/environments/environment';
import {
  ApiResponse,
  PagedResponse,
  TypeCredit,
  TypeCreditPayload,
  TypeCreditSearchParams,
} from '../../../features/types-credit/models/type-credit.model';

@Injectable({ providedIn: 'root' })
export class TypesCreditService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/types-credit`;

  /** Charge tous les types de crédit (sans filtre). */
  getAll(): Observable<PagedResponse<TypeCredit>> {
    return this.search({});
  }

  /**
   * Recherche avec filtres optionnels.
   * Les paramètres undefined/null ne sont pas envoyés.
   */
  search(params: TypeCreditSearchParams): Observable<PagedResponse<TypeCredit>> {
    let httpParams = new HttpParams();

    if (params.codePays)        httpParams = httpParams.set('codePays',        params.codePays);
    if (params.codeTypeCredit)  httpParams = httpParams.set('codeTypeCredit',  params.codeTypeCredit);
    if (params.libelle)         httpParams = httpParams.set('libelle',         params.libelle);
    if (params.actif !== undefined && params.actif !== null) {
      httpParams = httpParams.set('actif', String(params.actif));
    }

    return this.http
      .get<ApiResponse<PagedResponse<TypeCredit>>>(this.baseUrl, { params: httpParams })
      .pipe(map((res) => res.data));
  }

  create(payload: TypeCreditPayload): Observable<TypeCredit> {
    return this.http
      .post<ApiResponse<TypeCredit>>(this.baseUrl, payload)
      .pipe(map((res) => res.data));
  }

  update(id: string, payload: TypeCreditPayload): Observable<TypeCredit> {
    return this.http
      .put<ApiResponse<TypeCredit>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((res) => res.data));
  }

  delete(id: string): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => undefined));
  }

  toggleActif(id: string, actif: boolean): Observable<TypeCredit> {
    const params = new HttpParams().set('actif', String(actif));
    return this.http
      .patch<ApiResponse<TypeCredit>>(`${this.baseUrl}/${id}/statut`, null, { params })
      .pipe(map((res) => res.data));
  }
}
