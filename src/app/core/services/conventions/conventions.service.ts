import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@/environments/environment';
import {
  ClientVerificationDTO,
  ConventionRequestDTO,
  ConventionResponseDTO,
  ConventionSearchParams,
  ConventionSummaryDTO,
  ConventionUpdateRequestDTO,
  PagedResponse,
  StatutConvention,
} from '@/app/features/conventions/models/convention.model';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class ConventionsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl   = `${environment.apiBaseUrl}/conventions`;
  private readonly clientUrl = `${environment.apiBaseUrl}/clients`;

  /** Vérifie l'existence d'un indice client et retourne les infos employeur */
  verifierIndiceClient(indice: string): Observable<ClientVerificationDTO> {
    return this.http
      .get<ApiResponse<ClientVerificationDTO>>(`${this.clientUrl}/${encodeURIComponent(indice)}`)
      .pipe(map((res) => res.data));
  }

  search(params: ConventionSearchParams): Observable<PagedResponse<ConventionSummaryDTO>> {
    let httpParams = new HttpParams();
    if (params.q)            httpParams = httpParams.set('q', params.q);
    if (params.statut)       httpParams = httpParams.set('statut', params.statut);
    if (params.typeEmployeur) httpParams = httpParams.set('typeEmployeur', params.typeEmployeur);
    if (params.page != null) httpParams = httpParams.set('page', String(params.page));
    if (params.size != null) httpParams = httpParams.set('size', String(params.size));

    return this.http
      .get<ApiResponse<PagedResponse<ConventionSummaryDTO>>>(this.baseUrl, { params: httpParams })
      .pipe(map((res) => res.data));
  }

  getById(id: string): Observable<ConventionResponseDTO> {
    return this.http
      .get<ApiResponse<ConventionResponseDTO>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: ConventionRequestDTO): Observable<ConventionResponseDTO> {
    return this.http
      .post<ApiResponse<ConventionResponseDTO>>(this.baseUrl, payload)
      .pipe(map((res) => res.data));
  }

  update(id: string, payload: ConventionUpdateRequestDTO): Observable<ConventionResponseDTO> {
    return this.http
      .put<ApiResponse<ConventionResponseDTO>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((res) => res.data));
  }

  changerStatut(id: string, statut: StatutConvention): Observable<ConventionResponseDTO> {
    return this.http
      .patch<ApiResponse<ConventionResponseDTO>>(
        `${this.baseUrl}/${id}/statut`,
        null,
        { params: new HttpParams().set('statut', statut) },
      )
      .pipe(map((res) => res.data));
  }

  supprimer(id: string): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => void 0));
  }
}
