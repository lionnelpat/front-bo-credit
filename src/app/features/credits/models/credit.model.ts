import { ApiResponse, PagedResponse } from '../../types-credit/models/type-credit.model';

export type { ApiResponse, PagedResponse };

export type StatutCredit = 'BROUILLON' | 'EN_TEST' | 'ACTIF' | 'SUSPENDU' | 'ARCHIVE';
export type MethodeCalcul = 'AMORTISSEMENT_CONSTANT' | 'AMORTISSEMENT_DEGRESSIF' | 'IN_FINE' | 'PALIERS'

// ── Catalogue core banking (/api/v1/credits) ──────────────────────────────────

export interface CreditCatalogue {
  id: string;
  code: string;
  libelle: string;
}

export interface SyncResult {
  totalRecus: number;
  nouveaux: number;
  misAJour: number;
}

// ── Config paramétrage (/api/v1/credit-configs) ───────────────────────────────

export interface CreditConfigListItem {
  id: string;
  creditId: string;
  code: string;
  libelle: string;
  codePays: string | null;
  libellePays: string | null;
  typeCreditId: string | null;
  typeCreditCode: string | null;
  typeCreditLibelle: string | null;
  statut: StatutCredit;
}

export interface CreditConfig {
  id: string;
  creditId: string;
  code: string;
  libelle: string;
  description: string | null;
  statut: StatutCredit;
  methodeCalcul: MethodeCalcul | null;
  montantMin: number | null;
  montantMax: number | null;
  tauxMin: number | null;
  tauxMax: number | null;
  dureeMin: number | null;
  dureeMax: number | null;
  tauxStandard: number | null;
  codePays: string | null;
  libellePays: string | null;
  typeCreditId: string | null;
  typeCreditCode: string | null;
  typeCreditLibelle: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

// ── Payloads ──────────────────────────────────────────────────────────────────

export interface CreditConfigCreatePayload {
  creditId: string;
  libelle?: string | null;
  codePays: string | null;
  typeCreditId: string | null;
  description?: string | null;
  methodeCalcul?: MethodeCalcul | null;
  montantMin?: number | null;
  montantMax?: number | null;
  tauxMin?: number | null;
  tauxMax?: number | null;
  dureeMin?: number | null;
  dureeMax?: number | null;
  tauxStandard?: number | null;
}

export interface CreditConfigParametragePayload {
  libelle?: string | null;
  codePays?: string | null;
  typeCreditId?: string | null;
  description?: string | null;
  methodeCalcul?: MethodeCalcul | null;
  montantMin?: number | null;
  montantMax?: number | null;
  tauxMin?: number | null;
  tauxMax?: number | null;
  dureeMin?: number | null;
  dureeMax?: number | null;
  tauxStandard?: number | null;
}

// ── Recherche ─────────────────────────────────────────────────────────────────

export interface CreditConfigSearchParams {
  q?: string;
  codePays?: string;
  typeCreditId?: string;
  statut?: StatutCredit | null;
  page?: number;
  size?: number;
}
