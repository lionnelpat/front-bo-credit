export interface TypeCredit {
  id: string;
  code: string;
  codePays: string;
  libellePays: string;
  libelle: string;
  description: string | null;
  actif: boolean;
  montantMin: number;
  montantMax: number;
  dureeMinMois: number;
  dureeMaxMois: number;
  tauxNominalMin: number;
  tauxNominalMax: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface TypeCreditPayload {
  code: string;
  codePays: string;
  libelle: string;
  description?: string;
  actif: boolean;
  montantMin: number;
  montantMax: number;
  dureeMinMois: number;
  dureeMaxMois: number;
  tauxNominalMin: number;
  tauxNominalMax: number;
}

export interface TypeCreditSearchParams {
  codePays?: string;
  codeTypeCredit?: string;
  libelle?: string;
  actif?: boolean | null;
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

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
