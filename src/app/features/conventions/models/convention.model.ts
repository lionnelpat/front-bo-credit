import { PagedResponse } from '../../types-credit/models/type-credit.model';
export type { PagedResponse };

export type StatutConvention =
  | 'EN_ATTENTE_VALIDATION'
  | 'ACTIVE'
  | 'REJETEE'
  | 'SUSPENDUE'
  | 'EXPIREE'
  | 'ARCHIVE';

export type TypeEmployeur = 'PUBLIC' | 'PRIVE' | 'PARAPUBLIC' | 'ONG';

// ── Vérification indice client (/api/v1/clients/{indice}) ─────────────────────

export interface ClientVerificationDTO {
  indiceClient: string;
  raisonSociale: string;
  secteurActivite: string;
  existe: boolean;
}

// ── Liste (/api/v1/conventions GET) ──────────────────────────────────────────

export interface ConventionSummaryDTO {
  id: string;
  indiceClient: string;
  raisonSociale: string;
  typeEmployeur: TypeEmployeur;
  creditCode: string;
  creditLibelle: string;
  statut: StatutConvention;
  dateDebutValidite: string;
  dateFinValidite: string | null;
}

// ── Détail (/api/v1/conventions/{id}) ────────────────────────────────────────

export interface ConventionResponseDTO {
  id: string;
  indiceClient: string;
  raisonSociale: string;
  secteurActivite: string;
  typeEmployeur: TypeEmployeur;
  creditConfigId: string;
  creditCode: string;
  creditLibelle: string;
  tauxHt: number;
  apport: number | null;
  financement: number;
  fraisDossier: number;
  quotite: number | null;
  dureeMin: number;
  dureeMax: number;
  dateDebutValidite: string;
  dateFinValidite: string | null;
  observations: string | null;
  statut: StatutConvention;
  avertissementTaux: boolean;
  messageAvertissement: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

// ── Payloads ──────────────────────────────────────────────────────────────────

export interface ConventionRequestDTO {
  indiceClient: string;
  typeEmployeur: TypeEmployeur;
  creditConfigId: string;
  dureeMin: number;
  dureeMax: number;
  tauxHt: number;
  apport?: number | null;
  financement: number;
  fraisDossier: number;
  quotite?: number | null;
  dateDebutValidite: string;
  dateFinValidite?: string | null;
  observations?: string | null;
}

export type ConventionUpdateRequestDTO = Omit<ConventionRequestDTO, 'indiceClient'>;

// ── Recherche ─────────────────────────────────────────────────────────────────

export interface ConventionSearchParams {
  q?: string;
  statut?: StatutConvention | null;
  typeEmployeur?: TypeEmployeur | null;
  page?: number;
  size?: number;
}
