export interface LeadItem {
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

export interface LeadSearchParams {
  codePays?: string;
  statut?: string;
  canal?: string;
  search?: string;
  page?: number;
  size?: number;
}

export interface LeadsPage {
  content: LeadItem[];
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}
