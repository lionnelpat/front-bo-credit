import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@/environments/environment';
import { LeadItem, LeadSearchParams, LeadsPage } from '@/app/features/leads/models/lead.model';

interface ApiResponse<T> { success: boolean; data: T; }

interface LeadItemPayload {
  id: number;
  code_pays: string;
  produit_code: string;
  produit_nom: string;
  montant: number;
  duree_mois: number;
  montant_echeance: number;
  taux_saisi: number;
  taux_effectif: number;
  taux_endettement: number;
  alerte_endettement: boolean;
  statut: string;
  canal: string;
  date_simulation: string;
  prospect_nom: string | null;
  prospect_prenom: string | null;
  prospect_email: string | null;
  prospect_telephone: string | null;
  prospect_zone_code: string | null;
  prospect_zone_libelle: string | null;
}

interface LeadsPagePayload {
  content: LeadItemPayload[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

@Injectable({ providedIn: 'root' })
export class LeadsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/backoffice/leads`;

  search(params: LeadSearchParams): Observable<LeadsPage> {
    let httpParams = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 7));

    if (params.codePays) httpParams = httpParams.set('codePays', params.codePays);
    if (params.statut)   httpParams = httpParams.set('statut', params.statut);
    if (params.canal)    httpParams = httpParams.set('canal', params.canal);
    if (params.search)   httpParams = httpParams.set('search', params.search);

    return this.http
      .get<ApiResponse<LeadsPagePayload>>(this.baseUrl, { params: httpParams })
      .pipe(map((res) => ({
        content: res.data.content.map((p) => this._toLead(p)),
        size: res.data.page.size,
        number: res.data.page.number,
        totalElements: res.data.page.totalElements,
        totalPages: res.data.page.totalPages,
      })));
  }

  private _toLead(p: LeadItemPayload): LeadItem {
    return {
      id: p.id,
      codePays: p.code_pays,
      produitCode: p.produit_code,
      produitNom: p.produit_nom,
      montant: p.montant,
      dureeMois: p.duree_mois,
      montantEcheance: p.montant_echeance,
      tauxSaisi: p.taux_saisi,
      tauxEffectif: p.taux_effectif,
      tauxEndettement: p.taux_endettement,
      alerteEndettement: p.alerte_endettement,
      statut: p.statut,
      canal: p.canal,
      dateSimulation: p.date_simulation,
      prospectNom: p.prospect_nom,
      prospectPrenom: p.prospect_prenom,
      prospectEmail: p.prospect_email,
      prospectTelephone: p.prospect_telephone,
      prospectZoneCode: p.prospect_zone_code,
      prospectZoneLibelle: p.prospect_zone_libelle,
    };
  }
}
