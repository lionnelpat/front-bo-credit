import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
}

interface PagedResponse<T> {
  content: T[];
}

interface ApiResponse<T> {
  success: boolean;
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
}
