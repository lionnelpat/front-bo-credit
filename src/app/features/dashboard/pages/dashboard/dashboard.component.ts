import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { DashboardService } from '@/app/core/services/dashboard/dashboard.service';
import { PaysService } from '@/app/core/services/pays/pays.service';
import {
  DashboardStatsDTO,
  Periode,
  VolumetrieSemaine,
  ZonePerformance,
} from '@/app/features/dashboard/models/dashboard.model';

Chart.register(
  BarController,
  LineController,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Legend,
  Tooltip,
);

interface SelectOption<T> { label: string; value: T; }

interface ZoneRow extends ZonePerformance {
  simulationsEstimees: number;
}

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [DecimalPipe, FormsModule, SelectModule, TableModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, AfterViewInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly paysService      = inject(PaysService);
  private readonly destroyRef       = inject(DestroyRef);

  private chart: Chart | null = null;
  readonly chartCanvas = viewChild<ElementRef<HTMLCanvasElement>>('volumetrieCanvas');

  // ── Filtres ────────────────────────────────────────────────────────────────
  readonly codePays = signal<string | null>(null);
  readonly periode   = signal<Periode>('TRENTE_JOURS');

  readonly paysOptions: SelectOption<string | null>[] = [{ label: 'Tous les pays', value: null }];
  readonly periodeOptions: SelectOption<Periode>[] = [
    { label: '7 derniers jours',  value: 'SEPT_JOURS' },
    { label: '30 derniers jours', value: 'TRENTE_JOURS' },
    { label: '60 derniers jours', value: 'SOIXANTE_JOURS' },
    { label: '90 derniers jours', value: 'TOUT' },
  ];

  // ── Données ────────────────────────────────────────────────────────────────
  readonly loading    = signal(true);
  readonly stats      = signal<DashboardStatsDTO | null>(null);
  readonly volumetrie = signal<VolumetrieSemaine[]>([]);
  readonly zones      = signal<ZoneRow[]>([]);

  readonly periodeLabel = computed(() => {
    const map: Record<Periode, string> = {
      SEPT_JOURS:      '7 jours',
      TRENTE_JOURS:    '30 jours',
      SOIXANTE_JOURS:  '60 jours',
      TOUT:            '90 jours',
    };
    return map[this.periode()];
  });

  readonly tauxLeadsSurSimulations = computed(() => {
    const s = this.stats();
    if (!s || !s.totalSimulations) return 0;
    return Math.round((s.totalLeads / s.totalSimulations) * 1000) / 10;
  });

  readonly tauxDemandesSurLeads = computed(() => {
    const s = this.stats();
    if (!s || !s.totalLeads) return 0;
    return Math.round((s.simulationsEnAttente / s.totalLeads) * 1000) / 10;
  });

  constructor() {
    // Redessine le graphique dès que les données ou le canvas sont prêts
    effect(() => {
      const data = this.volumetrie();
      const canvas = this.chartCanvas();
      if (canvas && data.length) this._renderChart(canvas.nativeElement, data);
    });
  }

  ngOnInit(): void {
    this.paysService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pays) => {
        this.paysOptions.push(...pays.map((p) => ({ label: p.libelle, value: p.codePays })));
      },
    });
    this._reload();
  }

  ngAfterViewInit(): void {
    const data = this.volumetrie();
    const canvas = this.chartCanvas();
    if (canvas && data.length) this._renderChart(canvas.nativeElement, data);
  }

  onFiltersChange(): void {
    this._reload();
  }

  formatMontantMd(v: number | null | undefined): string {
    if (v == null) return '—';
    return (v / 1_000_000_000).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  formatMontantM(v: number | null | undefined): string {
    if (v == null) return '—';
    return `${(v / 1_000_000).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M`;
  }

  private _reload(): void {
    this.loading.set(true);
    const filters = { codePays: this.codePays(), periode: this.periode() };

    forkJoin({
      stats:      this.dashboardService.getStats(filters),
      volumetrie: this.dashboardService.getVolumetrie(filters.codePays),
      zones:      this.dashboardService.getPerformanceZones(filters),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ stats, volumetrie, zones }) => {
        this.stats.set(stats);
        this.volumetrie.set(volumetrie.semaines);
        this.zones.set(
          zones.zones
            .map((z) => ({
              ...z,
              simulationsEstimees: z.tauxConversionPct
                ? Math.round(z.leads / (z.tauxConversionPct / 100))
                : 0,
            }))
            .sort((a, b) => b.leads - a.leads),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private _renderChart(canvas: HTMLCanvasElement, data: VolumetrieSemaine[]): void {
    this.chart?.destroy();
    this.chart = new Chart(canvas, {
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            type: 'bar',
            label: 'Simulations',
            data: data.map((d) => d.simulations),
            backgroundColor: '#F7A901',
            borderRadius: 4,
            order: 2,
          },
          {
            type: 'line',
            label: 'Leads',
            data: data.map((d) => d.leads),
            borderColor: '#9f1c1c',
            backgroundColor: '#9f1c1c',
            pointBackgroundColor: '#9f1c1c',
            tension: 0.35,
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, pointStyle: 'rectRounded' },
          },
        },
        scales: {
          y: { beginAtZero: true, grid: { color: '#eef0f2' } },
          x: { grid: { display: false } },
        },
      },
    });
  }
}
