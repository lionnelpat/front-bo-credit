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
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { LeadsService } from '@/app/core/services/leads/leads.service';
import { LeadItem } from '../../models/lead.model';

interface SelectOption<T> { label: string; value: T; }

@Component({
  selector: 'app-leads-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    DatePipe,
    ButtonModule,
    TableModule,
    TagModule,
    SelectModule,
    InputTextModule,
    PaginatorModule,
  ],
  templateUrl: './leads-list.component.html',
  styleUrl: './leads-list.component.scss',
})
export class LeadsListComponent implements OnInit {
  private readonly service    = inject(LeadsService);
  private readonly destroyRef = inject(DestroyRef);

  // ── État liste ─────────────────────────────────────────────────────────────
  readonly items      = signal<LeadItem[]>([]);
  readonly loading    = signal(true);
  readonly totalItems = signal(0);
  readonly page       = signal(0);
  readonly pageSize   = signal(7);
  readonly pageStart  = computed(() => this.totalItems() === 0 ? 0 : this.page() * this.pageSize() + 1);
  readonly pageEnd    = computed(() => Math.min(this.page() * this.pageSize() + this.pageSize(), this.totalItems()));

  // ── Filtres ────────────────────────────────────────────────────────────────
  // NB: l'API /backoffice/leads n'expose ni "conseiller" ni "agence" comme
  // critères de recherche — ces deux sélecteurs restent donc inertes (un seul
  // choix possible) jusqu'à ce que le backend les fournisse.
  readonly statutOptions: SelectOption<string | null>[] = [
    { label: 'Tous',       value: null },
    { label: 'Soumise',    value: 'SOUMISE' },
    { label: 'En cours',   value: 'EN_COURS' },
    { label: 'Traitée',    value: 'TRAITEE' },
    { label: 'Annulée',    value: 'ANNULEE' },
  ];

  readonly conseillerOptions: SelectOption<null>[] = [{ label: 'Tous les conseillers', value: null }];
  readonly agenceOptions: SelectOption<null>[]     = [{ label: 'Toutes les agences',   value: null }];

  readonly canalOptions: SelectOption<string | null>[] = [
    { label: 'Toutes les sources', value: null },
    { label: 'Mobile',             value: 'MOBILE' },
    { label: 'Site',               value: 'WEB' },
    { label: 'Agence',             value: 'AGENCE' },
  ];

  readonly searchForm = new FormGroup({
    statut: new FormControl<string | null>(null),
    canal:  new FormControl<string | null>(null),
    search: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this._reload();
  }

  filtrer(): void {
    this.page.set(0);
    this._reload();
  }

  get hasActiveFilters(): boolean {
    const v = this.searchForm.getRawValue();
    return !!(v.statut || v.canal || v.search);
  }

  onPageChange(event: PaginatorState): void {
    const newPage = Math.floor((event.first ?? 0) / (event.rows ?? this.pageSize()));
    this.page.set(newPage);
    this._reload();
  }

  private _reload(): void {
    this.loading.set(true);
    const v = this.searchForm.getRawValue();

    this.service.search({
      statut: v.statut ?? undefined,
      canal:  v.canal  ?? undefined,
      search: v.search || undefined,
      page:   this.page(),
      size:   this.pageSize(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next:  (p) => { this.items.set(p.content); this.totalItems.set(p.totalElements); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  // ── Helpers affichage ──────────────────────────────────────────────────────
  prospectLabel(item: LeadItem): string {
    if (!item.prospectNom && !item.prospectPrenom) return '-';
    return `${item.prospectPrenom ?? ''} ${item.prospectNom ?? ''}`.trim() || '-';
  }

  prospectInitials(item: LeadItem): string {
    const p = (item.prospectPrenom ?? '').charAt(0);
    const n = (item.prospectNom ?? '').charAt(0);
    const initials = `${p}${n}`.toUpperCase();
    return initials || '-';
  }

  canalIcon(canal: string | null): string {
    const map: Record<string, string> = {
      MOBILE: 'pi pi-mobile',
      WEB:    'pi pi-globe',
      AGENCE: 'pi pi-building',
    };
    return map[canal ?? ''] ?? 'pi pi-circle';
  }

  canalLabel(canal: string | null): string {
    const map: Record<string, string> = { MOBILE: 'Mobile', WEB: 'Site', AGENCE: 'Agence' };
    return canal ? (map[canal] ?? canal) : '-';
  }

  statutSeverity(s: string | null): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    const map: Record<string, 'success' | 'warn' | 'danger' | 'secondary' | 'info'> = {
      SOUMISE:  'info',
      EN_COURS: 'warn',
      TRAITEE:  'success',
      ANNULEE:  'danger',
    };
    return s ? (map[s] ?? 'secondary') : 'secondary';
  }

  statutLabel(s: string | null): string {
    const map: Record<string, string> = {
      SOUMISE:  'Nouveau',
      EN_COURS: 'En cours',
      TRAITEE:  'Converti',
      ANNULEE:  'Perdu',
    };
    return s ? (map[s] ?? s) : '-';
  }

  dash(value: string | number | null | undefined): string {
    return value === null || value === undefined || value === '' ? '-' : String(value);
  }
}
