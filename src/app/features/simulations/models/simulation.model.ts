export type PeriodeSimulation = 'SEPT_JOURS' | 'TRENTE_JOURS' | 'SOIXANTE_JOURS' | 'TOUT';

export interface SimulationListItem {
  id: number;
  codePays: string;
  produitCode: string;
  produitNom: string;
  montant: number;
  dureeMois: number;
  montantEcheance: number;
  tauxSaisi: number;
  tauxEffectif: number;
  tauxEndettement: number;
  alerteEndettement: boolean;
  statut: string;
  canal: string;
  dateSimulation: string;
  prospectNom: string | null;
  prospectPrenom: string | null;
  prospectEmail: string | null;
  prospectTelephone: string | null;
  prospectZoneCode: string | null;
  prospectZoneLibelle: string | null;
}

export interface StatProduit {
  produitCode: string;
  produitNom: string;
  count: number;
}

export interface StatsSimulation {
  codePays: string | null;
  total: number;
  soumises: number;
  enCours: number;
  traitees: number;
  annulees: number;
  alertesEndettement: number;
  montantMoyen: number;
  dureeMoyenneMois: number;
  tauxEndettementMoyen: number;
  repartitionParProduit: StatProduit[];
}

export interface ProspectDetail {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  zoneCode: string;
  zoneLibelle: string;
  dateContact: string;
}

export interface SimulationDetail {
  id: number;
  codePays: string;
  produitCode: string;
  produitNom: string;
  methodeCalcul: string;
  montant: number;
  dureeMois: number;
  tauxSaisi: number;
  coefficientTaxe: number;
  tauxEffectif: number;
  montantEcheance: number;
  montantTotalCredit: number;
  montantTotalInterets: number;
  salaire: number;
  tauxEndettement: number;
  alerteEndettement: boolean;
  statut: string;
  canal: string;
  dateSimulation: string;
  prospect: ProspectDetail | null;
}

export interface SimulationSearchParams {
  codePays?: string;
  produitCode?: string;
  statut?: string;
  dateDebut?: string;
  dateFin?: string;
  alerteEndettement?: boolean;
  search?: string;
  periode?: PeriodeSimulation;
  page?: number;
  size?: number;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements: number;
}
