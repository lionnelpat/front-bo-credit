export type Periode = 'SEPT_JOURS' | 'TRENTE_JOURS' | 'SOIXANTE_JOURS' | 'TOUT';

export interface DashboardFilters {
  codePays: string | null;
  periode: Periode;
}

export interface DashboardStatsDTO {
  codePays: string | null;
  periode: Periode;
  totalSimulations: number;
  totalLeads: number;
  tauxConversionPct: number;
  montantCumule: number;
  montantMoyen: number;
  simulationsEnAttente: number;
  evolutionSimulationsPct: number;
}

export interface VolumetrieSemaine {
  label: string;
  simulations: number;
  leads: number;
}

export interface DashboardVolumetrieDTO {
  semaines: VolumetrieSemaine[];
}

export interface ZonePerformance {
  zoneCode: string;
  zoneLibelle: string;
  leads: number;
  montantMoyen: number;
  tauxConversionPct: number;
}

export interface DashboardPerformanceZonesDTO {
  zones: ZonePerformance[];
}
