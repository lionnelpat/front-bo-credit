import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@/environments/environment';

export interface Pays {
  id: string;
  codePays: string;
  libelle: string;
  devise: string;
  tauxTva: number;
  tauxUsureMax: number;
  actif: boolean;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface PaysPayload {
  codePays: string;
  libelle: string;
  devise: string;
  tauxTva: number;
  tauxUsureMax: number;
  actif: boolean;
}

export interface PaysPage {
  content: Pays[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class PaysService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/pays`;

  getAll(): Observable<Pays[]> {
    return this.http
      .get<ApiResponse<PagedResponse<Pays>>>(this.baseUrl)
      .pipe(map((res) => res.data.content));
  }

  search(page = 0, size = 20): Observable<PaysPage> {
    const params = new HttpParams().set('page', String(page)).set('size', String(size));
    return this.http
      .get<ApiResponse<PagedResponse<Pays>>>(this.baseUrl, { params })
      .pipe(map((res) => ({
        content: res.data.content,
        totalElements: res.data.totalElements,
        totalPages: res.data.totalPages,
        number: res.data.number,
        size: res.data.size,
      })));
  }

  create(payload: PaysPayload): Observable<Pays> {
    return this.http
      .post<ApiResponse<Pays>>(this.baseUrl, payload)
      .pipe(map((res) => res.data));
  }

  update(id: string, payload: PaysPayload): Observable<Pays> {
    return this.http
      .put<ApiResponse<Pays>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((res) => res.data));
  }
}
