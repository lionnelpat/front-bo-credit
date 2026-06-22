import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@/environments/environment';
import {
  DashboardFilters,
  DashboardPerformanceZonesDTO,
  DashboardStatsDTO,
  DashboardVolumetrieDTO,
  Periode,
  VolumetrieSemaine,
  ZonePerformance,
} from '@/app/features/dashboard/models/dashboard.model';

interface ApiResponse<T> { success: boolean; data: T; }

interface StatsApiPayload {
  code_pays: string | null;
  periode: Periode;
  total_simulations: number;
  total_leads: number;
  taux_conversion_pct: number;
  montant_cumule: number;
  montant_moyen: number;
  simulations_en_attente: number;
  evolution_simulations_pct: number;
}

interface VolumetrieApiPayload {
  semaines: VolumetrieSemaine[];
}

interface ZonePerformanceApiPayload {
  zone_code: string;
  zone_libelle: string;
  leads: number;
  montant_moyen: number;
  taux_conversion_pct: number;
}

interface PerformanceZonesApiPayload {
  zones: ZonePerformanceApiPayload[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/backoffice/dashboard`;

  getStats(filters: DashboardFilters): Observable<DashboardStatsDTO> {
    return this.http
      .get<ApiResponse<StatsApiPayload>>(`${this.baseUrl}/stats`, { params: this._buildParams(filters, true) })
      .pipe(map((res) => this._toStats(res.data)));
  }

  /** Fenêtre fixe des 8 dernières semaines, indépendante du filtre période. */
  getVolumetrie(codePays: string | null): Observable<DashboardVolumetrieDTO> {
    return this.http
      .get<ApiResponse<VolumetrieApiPayload>>(`${this.baseUrl}/volumetrie`, {
        params: this._buildParams({ codePays, periode: 'TRENTE_JOURS' }, false),
      })
      .pipe(map((res) => ({ semaines: res.data.semaines })));
  }

  getPerformanceZones(filters: DashboardFilters): Observable<DashboardPerformanceZonesDTO> {
    return this.http
      .get<ApiResponse<PerformanceZonesApiPayload>>(`${this.baseUrl}/performance-zones`, {
        params: this._buildParams(filters, true),
      })
      .pipe(map((res) => ({ zones: res.data.zones.map((z) => this._toZone(z)) })));
  }

  private _buildParams(filters: DashboardFilters, includePeriode: boolean): HttpParams {
    let params = new HttpParams();
    if (filters.codePays) params = params.set('codePays', filters.codePays);
    if (includePeriode)   params = params.set('periode', filters.periode);
    return params;
  }

  private _toStats(d: StatsApiPayload): DashboardStatsDTO {
    return {
      codePays:                d.code_pays,
      periode:                 d.periode,
      totalSimulations:        d.total_simulations,
      totalLeads:              d.total_leads,
      tauxConversionPct:       d.taux_conversion_pct,
      montantCumule:           d.montant_cumule,
      montantMoyen:            d.montant_moyen,
      simulationsEnAttente:    d.simulations_en_attente,
      evolutionSimulationsPct: d.evolution_simulations_pct,
    };
  }

  private _toZone(z: ZonePerformanceApiPayload): ZonePerformance {
    return {
      zoneCode:          z.zone_code,
      zoneLibelle:       z.zone_libelle,
      leads:             z.leads,
      montantMoyen:      z.montant_moyen,
      tauxConversionPct: z.taux_conversion_pct,
    };
  }
}
