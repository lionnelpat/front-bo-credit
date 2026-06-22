import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { SimulationsService } from '@/app/core/services/simulations/simulations.service';
import { TypesCreditService } from '@/app/core/services/types-credit/types-credit.service';
import {
  PeriodeSimulation,
  SimulationDetail,
  SimulationListItem,
  StatsSimulation,
} from '../../models/simulation.model';
import { SimulationDetailDialogComponent } from '../../components/simulation-detail-dialog/simulation-detail-dialog.component';

interface SelectOption<T> { label: string; value: T; }

@Component({
  selector: 'app-simulations-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    DecimalPipe,
    ButtonModule,
    TableModule,
    TagModule,
    SelectModule,
    InputTextModule,
    PaginatorModule,
    SimulationDetailDialogComponent,
  ],
  templateUrl: './simulations-list.component.html',
  styleUrl: './simulations-list.component.scss',
})
export class SimulationsListComponent implements OnInit {
  private readonly service          = inject(SimulationsService);
  private readonly typesCreditService = inject(TypesCreditService);
  private readonly destroyRef       = inject(DestroyRef);

  // ── État liste ─────────────────────────────────────────────────────────────
  readonly items      = signal<SimulationListItem[]>([]);
  readonly loading    = signal(true);
  readonly totalItems = signal(0);
  readonly page       = signal(0);
  readonly pageSize   = signal(8);
  readonly pageStart  = computed(() => this.totalItems() === 0 ? 0 : this.page() * this.pageSize() + 1);
  readonly pageEnd    = computed(() => Math.min(this.page() * this.pageSize() + this.pageSize(), this.totalItems()));

  // ── Stats ──────────────────────────────────────────────────────────────────
  readonly stats = signal<StatsSimulation | null>(null);

  readonly tauxTraitees = computed(() => {
    const s = this.stats();
    if (!s || !s.total) return 0;
    return Math.round((s.traitees / s.total) * 1000) / 10;
  });

  readonly tauxAlertes = computed(() => {
    const s = this.stats();
    if (!s || !s.total) return 0;
    return Math.round((s.alertesEndettement / s.total) * 1000) / 10;
  });

  // ── Dialog détail ──────────────────────────────────────────────────────────
  readonly detailVisible    = signal(false);
  readonly detailSimulation = signal<SimulationDetail | null>(null);

  // ── Filtres ────────────────────────────────────────────────────────────────
  readonly canalOptions: SelectOption<string | null>[] = [
    { label: 'Tous les canaux',      value: null },
    { label: 'CBAO Mobile',          value: 'CBAO Mobile' },
    { label: 'Site institutionnel',  value: 'Site institutionnel' },
    { label: 'Agence',               value: 'Agence' },
  ];

  readonly typeCreditOptions = signal<SelectOption<string | null>[]>([
    { label: 'Tous les types', value: null },
  ]);

  readonly periodeOptions: SelectOption<PeriodeSimulation>[] = [
    { label: '7 derniers jours',  value: 'SEPT_JOURS' },
    { label: '30 derniers jours', value: 'TRENTE_JOURS' },
    { label: '60 derniers jours', value: 'SOIXANTE_JOURS' },
    { label: '90 derniers jours', value: 'TOUT' },
  ];

  readonly searchForm = new FormGroup({
    canal:       new FormControl<string | null>(null),
    produitCode: new FormControl<string | null>(null),
    periode:     new FormControl<PeriodeSimulation>('TRENTE_JOURS', { nonNullable: true }),
    search:      new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.typesCreditService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => {
        this.typeCreditOptions.update((opts) => [
          ...opts,
          ...p.content.map((t) => ({ label: t.libelle, value: t.code })),
        ]);
      },
    });

    this._loadStats();
    this._initSearch();
  }

  private _loadStats(): void {
    this.service.getStats(null).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (s) => this.stats.set(s),
    });
  }

  private _initSearch(): void {
    this.searchForm.valueChanges.pipe(
      debounceTime(350),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      switchMap((v) => {
        this.loading.set(true);
        this.page.set(0);
        return this.service.search(this._buildParams(v, 0));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next:  (p) => { this.items.set(p.content); this.totalItems.set(p.totalElements); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
    this.searchForm.updateValueAndValidity({ emitEvent: true });
  }

  private _buildParams(
    v: Partial<{ canal: string | null; produitCode: string | null; periode: PeriodeSimulation; search: string }>,
    page: number,
  ) {
    return {
      produitCode: v.produitCode ?? undefined,
      search:      v.search      || undefined,
      periode:     v.periode     ?? 'TRENTE_JOURS',
      page,
      size: this.pageSize(),
    };
  }

  onPageChange(event: PaginatorState): void {
    const newPage = Math.floor((event.first ?? 0) / (event.rows ?? this.pageSize()));
    this.page.set(newPage);
    this.loading.set(true);
    this.service.search(this._buildParams(this.searchForm.getRawValue(), newPage)).subscribe({
      next:  (p) => { this.items.set(p.content); this.totalItems.set(p.totalElements); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  resetSearch(): void {
    this.searchForm.reset({ canal: null, produitCode: null, periode: 'TRENTE_JOURS', search: '' });
  }

  get hasActiveFilters(): boolean {
    const v = this.searchForm.getRawValue();
    return !!(v.canal || v.produitCode || v.search || v.periode !== 'TRENTE_JOURS');
  }

  openDetail(item: SimulationListItem): void {
    this.service.getDetail(item.id, item.codePays).subscribe({
      next: (detail) => { this.detailSimulation.set(detail); this.detailVisible.set(true); },
    });
  }

  closeDetail(): void {
    this.detailVisible.set(false);
    this.detailSimulation.set(null);
  }

  prospectLabel(item: SimulationListItem): string {
    if (!item.prospectNom && !item.prospectPrenom) return 'Anonyme';
    return `${item.prospectPrenom ?? ''} ${item.prospectNom ?? ''}`.trim();
  }

  prospectInitials(item: SimulationListItem): string {
    const p = (item.prospectPrenom ?? '').charAt(0);
    const n = (item.prospectNom ?? '').charAt(0);
    return `${p}${n}`.toUpperCase();
  }

  formatMontantMd(v: number | null | undefined): string {
    if (v == null) return '—';
    return (v / 1_000_000_000).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
}
