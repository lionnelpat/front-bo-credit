import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@/environments/environment';
import {
  PagedResponse,
  SimulationDetail,
  SimulationListItem,
  SimulationSearchParams,
  StatsSimulation,
} from '@/app/features/simulations/models/simulation.model';

interface ApiResponse<T> { success: boolean; data: T; }

interface SimulationListItemPayload {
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

interface StatProduitPayload { produit_code: string; produit_nom: string; count: number; }

interface StatsSimulationPayload {
  code_pays: string | null;
  total: number;
  soumises: number;
  en_cours: number;
  traitees: number;
  annulees: number;
  alertes_endettement: number;
  montant_moyen: number;
  duree_moyenne_mois: number;
  taux_endettement_moyen: number;
  repartition_par_produit: StatProduitPayload[];
}

interface ProspectDetailPayload {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  zone_code: string;
  zone_libelle: string;
  date_contact: string;
}

interface SimulationDetailPayload {
  id: number;
  code_pays: string;
  produit_code: string;
  produit_nom: string;
  methode_calcul: string;
  montant: number;
  duree_mois: number;
  taux_saisi: number;
  coefficient_taxe: number;
  taux_effectif: number;
  montant_echeance: number;
  montant_total_credit: number;
  montant_total_interets: number;
  salaire: number;
  taux_endettement: number;
  alerte_endettement: boolean;
  statut: string;
  canal: string;
  date_simulation: string;
  prospect: ProspectDetailPayload | null;
}

@Injectable({ providedIn: 'root' })
export class SimulationsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/backoffice/simulations`;

  search(params: SimulationSearchParams): Observable<PagedResponse<SimulationListItem>> {
    let httpParams = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 20));

    if (params.codePays)          httpParams = httpParams.set('codePays', params.codePays);
    if (params.produitCode)       httpParams = httpParams.set('produitCode', params.produitCode);
    if (params.statut)            httpParams = httpParams.set('statut', params.statut);
    if (params.dateDebut)         httpParams = httpParams.set('dateDebut', params.dateDebut);
    if (params.dateFin)           httpParams = httpParams.set('dateFin', params.dateFin);
    if (params.alerteEndettement !== undefined && params.alerteEndettement !== null) {
      httpParams = httpParams.set('alerteEndettement', String(params.alerteEndettement));
    }
    if (params.search)            httpParams = httpParams.set('search', params.search);
    if (params.periode)           httpParams = httpParams.set('periode', params.periode);

    return this.http
      .get<ApiResponse<PagedResponse<SimulationListItemPayload>>>(this.baseUrl, { params: httpParams })
      .pipe(map((res) => ({ ...res.data, content: res.data.content.map((c) => this._toListItem(c)) })));
  }

  getStats(codePays: string | null): Observable<StatsSimulation> {
    let httpParams = new HttpParams();
    if (codePays) httpParams = httpParams.set('codePays', codePays);

    return this.http
      .get<ApiResponse<StatsSimulationPayload>>(`${this.baseUrl}/stats`, { params: httpParams })
      .pipe(map((res) => this._toStats(res.data)));
  }

  getDetail(id: number, codePays?: string | null): Observable<SimulationDetail> {
    let httpParams = new HttpParams();
    if (codePays) httpParams = httpParams.set('codePays', codePays);

    return this.http
      .get<ApiResponse<SimulationDetailPayload>>(`${this.baseUrl}/${id}`, { params: httpParams })
      .pipe(map((res) => this._toDetail(res.data)));
  }

  private _toListItem(p: SimulationListItemPayload): SimulationListItem {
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

  private _toStats(p: StatsSimulationPayload): StatsSimulation {
    return {
      codePays: p.code_pays,
      total: p.total,
      soumises: p.soumises,
      enCours: p.en_cours,
      traitees: p.traitees,
      annulees: p.annulees,
      alertesEndettement: p.alertes_endettement,
      montantMoyen: p.montant_moyen,
      dureeMoyenneMois: p.duree_moyenne_mois,
      tauxEndettementMoyen: p.taux_endettement_moyen,
      repartitionParProduit: (p.repartition_par_produit ?? []).map((sp) => ({
        produitCode: sp.produit_code,
        produitNom: sp.produit_nom,
        count: sp.count,
      })),
    };
  }

  private _toDetail(p: SimulationDetailPayload): SimulationDetail {
    return {
      id: p.id,
      codePays: p.code_pays,
      produitCode: p.produit_code,
      produitNom: p.produit_nom,
      methodeCalcul: p.methode_calcul,
      montant: p.montant,
      dureeMois: p.duree_mois,
      tauxSaisi: p.taux_saisi,
      coefficientTaxe: p.coefficient_taxe,
      tauxEffectif: p.taux_effectif,
      montantEcheance: p.montant_echeance,
      montantTotalCredit: p.montant_total_credit,
      montantTotalInterets: p.montant_total_interets,
      salaire: p.salaire,
      tauxEndettement: p.taux_endettement,
      alerteEndettement: p.alerte_endettement,
      statut: p.statut,
      canal: p.canal,
      dateSimulation: p.date_simulation,
      prospect: p.prospect
        ? {
            id: p.prospect.id,
            nom: p.prospect.nom,
            prenom: p.prospect.prenom,
            email: p.prospect.email,
            telephone: p.prospect.telephone,
            zoneCode: p.prospect.zone_code,
            zoneLibelle: p.prospect.zone_libelle,
            dateContact: p.prospect.date_contact,
          }
        : null,
    };
  }
}
