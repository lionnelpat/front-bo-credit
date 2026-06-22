import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MenuModule } from 'primeng/menu';
import { ToastModule } from 'primeng/toast';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { MessageService, MenuItem } from 'primeng/api';
import { CreditConfigsService } from '@/app/core/services/credit-configs/credit-configs.service';
import { PaysService, Pays } from '@/app/core/services/pays/pays.service';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';
import {
  CreditConfigListItem,
  CreditConfig,
  CreditConfigCreatePayload,
  CreditConfigParametragePayload,
  CreditConfigSearchParams,
  StatutCredit,
} from '../../models/credit.model';
import { CreditConfigFormDialogComponent } from '../../components/credit-config-form-dialog/credit-config-form-dialog.component';
import { CreditDetailDialogComponent } from '../../components/credit-detail-dialog/credit-detail-dialog.component';

type SaveEvent =
  | { mode: 'create'; payload: CreditConfigCreatePayload; activate: boolean }
  | { mode: 'edit';   payload: CreditConfigParametragePayload; activate: boolean };

interface StatutOption { label: string; value: StatutCredit | null; }

@Component({
  selector: 'app-credits-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    TableModule,
    TagModule,
    MenuModule,
    ToastModule,
    SelectModule,
    InputTextModule,
    PaginatorModule,
    CreditConfigFormDialogComponent,
    CreditDetailDialogComponent,
  ],
  providers: [MessageService],
  templateUrl: './credits-list.component.html',
  styleUrl: './credits-list.component.scss',
})
export class CreditsListComponent implements OnInit {
  private readonly service        = inject(CreditConfigsService);
  private readonly paysService    = inject(PaysService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef     = inject(DestroyRef);

  // ── État ───────────────────────────────────────────────────────────────────
  readonly items      = signal<CreditConfigListItem[]>([]);
  readonly loading    = signal(true);
  readonly totalItems = signal(0);
  readonly page       = signal(0);
  readonly pageSize   = signal(10);
  readonly pageStart  = computed(() => this.page() * this.pageSize() + 1);
  readonly pageEnd    = computed(() => Math.min(this.page() * this.pageSize() + this.pageSize(), this.totalItems()));

  // ── Dialogs ────────────────────────────────────────────────────────────────
  readonly formVisible    = signal(false);
  readonly detailVisible  = signal(false);
  readonly selectedConfig = signal<CreditConfig | null>(null);
  readonly formDialog     = viewChild(CreditConfigFormDialogComponent);

  // ── Menu contextuel ────────────────────────────────────────────────────────
  readonly actionMenuItems = signal<MenuItem[]>([]);
  private _menuTarget: CreditConfigListItem | null = null;

  // ── Filtres ────────────────────────────────────────────────────────────────
  readonly paysOptions   = signal<Pays[]>([]);
  readonly statutOptions: StatutOption[] = [
    { label: 'Tous les statuts', value: null       },
    { label: 'Brouillon',        value: 'BROUILLON' },
    { label: 'En test',          value: 'EN_TEST'   },
    { label: 'Actif',            value: 'ACTIF'     },
    { label: 'Suspendu',         value: 'SUSPENDU'  },
    { label: 'Archivé',          value: 'ARCHIVE'   },
  ];

  readonly searchForm = new FormGroup({
    q:       new FormControl('',   { nonNullable: true }),
    codePays: new FormControl<string | null>(null),
    statut:   new FormControl<StatutCredit | null>(null),
  });

  // ── Init ───────────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.paysService.getAll().subscribe({ next: (list) => this.paysOptions.set(list) });
    this._initSearch();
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
      error: () => { this.loading.set(false); this._toast('error', 'Erreur', 'Impossible de charger les crédits'); },
    });
    this.searchForm.updateValueAndValidity({ emitEvent: true });
  }

  private _buildParams(
    v: Partial<{ q: string; codePays: string | null; statut: StatutCredit | null }>,
    page: number,
  ): CreditConfigSearchParams {
    return {
      q:        v.q        || undefined,
      codePays: v.codePays || undefined,
      statut:   v.statut   ?? undefined,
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
      error: () => { this.loading.set(false); },
    });
  }

  resetSearch(): void {
    this.searchForm.reset({ q: '', codePays: null, statut: null });
  }

  get hasActiveFilters(): boolean {
    const v = this.searchForm.getRawValue();
    return !!(v.q || v.codePays || v.statut);
  }

  // ── Détail ─────────────────────────────────────────────────────────────────
  openDetail(item: CreditConfigListItem): void {
    this.service.getById(item.id).subscribe({
      next:  (cfg) => { this.selectedConfig.set(cfg); this.detailVisible.set(true); },
      error: () => this._toast('error', 'Erreur', 'Impossible de charger le détail'),
    });
  }

  closeDetail(): void { this.detailVisible.set(false); this.selectedConfig.set(null); }

  // ── Formulaire (création / édition) ───────────────────────────────────────
  openCreateForm(): void {
    this.selectedConfig.set(null);
    this.detailVisible.set(false);
    this.formVisible.set(true);
  }

  openEditForm(item: CreditConfigListItem | CreditConfig): void {
    this.service.getById(item.id).subscribe({
      next:  (cfg) => { this.selectedConfig.set(cfg); this.detailVisible.set(false); this.formVisible.set(true); },
      error: () => this._toast('error', 'Erreur', 'Impossible de charger le crédit'),
    });
  }

  closeForm(): void { this.formVisible.set(false); this.selectedConfig.set(null); }

  onSaved(event: SaveEvent): void {
    const dialog = this.formDialog();
    const cfg    = this.selectedConfig();

    if (event.mode === 'create') {
      this.service.create(event.payload).subscribe({
        next:  (created) => this._afterSave(created, event.activate, dialog, true),
        error: (err: HttpErrorResponse) => dialog?.setError(err.error?.message ?? 'Une erreur est survenue'),
      });
    } else {
      if (!cfg) return;
      this.service.parametrer(cfg.id, event.payload).subscribe({
        next:  (updated) => this._afterSave(updated, event.activate, dialog, false),
        error: (err: HttpErrorResponse) => dialog?.setError(err.error?.message ?? 'Une erreur est survenue'),
      });
    }
  }

  private _afterSave(
    result: CreditConfig,
    activate: boolean,
    dialog: CreditConfigFormDialogComponent | undefined,
    isCreate: boolean,
  ): void {
    if (activate && result.statut !== 'ACTIF') {
      this.service.changerStatut(result.id, 'ACTIF').subscribe({
        next: (activated) => {
          dialog?.setLoading(false);
          this._applyResult(activated, isCreate);
          this._toast('success', 'Succès', isCreate ? 'Crédit créé et activé' : 'Crédit mis à jour et activé');
          this.closeForm();
        },
        error: (err: HttpErrorResponse) => dialog?.setError(err.error?.message ?? 'Erreur lors de l\'activation'),
      });
    } else {
      dialog?.setLoading(false);
      this._applyResult(result, isCreate);
      this._toast('success', 'Succès', isCreate ? 'Crédit créé' : 'Paramétrage mis à jour');
      this.closeForm();
    }
  }

  private _applyResult(cfg: CreditConfig, isCreate: boolean): void {
    const asListItem: CreditConfigListItem = {
      id: cfg.id, creditId: cfg.creditId, code: cfg.code, libelle: cfg.libelle,
      codePays: cfg.codePays, libellePays: cfg.libellePays,
      typeCreditId: cfg.typeCreditId, typeCreditCode: cfg.typeCreditCode, typeCreditLibelle: cfg.typeCreditLibelle,
      statut: cfg.statut,
    };
    if (isCreate) {
      this.items.update((list) => [asListItem, ...list]);
      this.totalItems.update((n) => n + 1);
    } else {
      this.items.update((list) => list.map((c) => c.id === cfg.id ? asListItem : c));
    }
  }

  // ── Menu contextuel ────────────────────────────────────────────────────────
  openActionMenu(event: Event, item: CreditConfigListItem, menu: unknown): void {
    this._menuTarget = item;
    const items: MenuItem[] = [
      { label: 'Voir le détail', icon: 'pi pi-eye',    command: () => this.openDetail(this._menuTarget!) },
      { label: 'Paramétrer',     icon: 'pi pi-pencil', command: () => this.openEditForm(this._menuTarget!) },
      { separator: true },
    ];

    const { statut } = item;
    if (statut === 'BROUILLON') {
      items.push({ label: 'Passer en test', icon: 'pi pi-flask',        styleClass: 'info-item',
        command: () => this._changerStatut(this._menuTarget!, 'EN_TEST') });
      items.push({ label: 'Activer',        icon: 'pi pi-check-circle', styleClass: 'success-item',
        command: () => this._changerStatut(this._menuTarget!, 'ACTIF') });
    } else if (statut === 'EN_TEST') {
      items.push({ label: 'Activer',    icon: 'pi pi-check-circle', styleClass: 'success-item',
        command: () => this._changerStatut(this._menuTarget!, 'ACTIF') });
      items.push({ label: 'Suspendre',  icon: 'pi pi-pause-circle', styleClass: 'warn-item',
        command: () => this._changerStatut(this._menuTarget!, 'SUSPENDU') });
    } else if (statut === 'ACTIF') {
      items.push({ label: 'Suspendre',  icon: 'pi pi-pause-circle', styleClass: 'warn-item',
        command: () => this._changerStatut(this._menuTarget!, 'SUSPENDU') });
    } else if (statut === 'SUSPENDU') {
      items.push({ label: 'Réactiver',  icon: 'pi pi-check-circle', styleClass: 'success-item',
        command: () => this._changerStatut(this._menuTarget!, 'ACTIF') });
    }
    if (statut !== 'ARCHIVE') {
      items.push({ label: 'Archiver', icon: 'pi pi-ban', styleClass: 'danger-item',
        command: () => this._changerStatut(this._menuTarget!, 'ARCHIVE') });
    }

    this.actionMenuItems.set(items);
    (menu as { toggle: (e: Event) => void }).toggle(event);
  }

  private _changerStatut(item: CreditConfigListItem, statut: StatutCredit): void {
    const prev = item.statut;
    this.items.update((list) => list.map((c) => c.id === item.id ? { ...c, statut } : c));
    this.service.changerStatut(item.id, statut).subscribe({
      next: () => this._toast('success', 'Statut mis à jour', `${item.libelle} → ${this.statutLabel(statut)}`),
      error: (err: HttpErrorResponse) => {
        this.items.update((list) => list.map((c) => c.id === item.id ? { ...c, statut: prev } : c));
        this._toast('error', 'Erreur', err.error?.message ?? 'Impossible de modifier le statut');
      },
    });
  }

  // ── Helpers affichage ──────────────────────────────────────────────────────
  getFlag(code: string | null): string { return code ? getFlagEmoji(code) : ''; }

  statutSeverity(s: StatutCredit): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    return ({ ACTIF: 'success', EN_TEST: 'info', SUSPENDU: 'warn', ARCHIVE: 'danger', BROUILLON: 'secondary' } as const)[s] ?? 'secondary';
  }

  statutLabel(s: StatutCredit): string {
    return ({ ACTIF: 'Actif', EN_TEST: 'En test', SUSPENDU: 'Suspendu', ARCHIVE: 'Archivé', BROUILLON: 'Brouillon' } as const)[s] ?? s;
  }

  formatRange(min: number | null, max: number | null, suffix = ''): string {
    if (min == null && max == null) return '—';
    const fmt = (n: number) => n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 1_000 ? `${n / 1_000}K` : `${n}`;
    return `${min != null ? fmt(min) : '?'} - ${max != null ? fmt(max) : '?'}${suffix}`;
  }

  private _toast(severity: string, summary: string, detail: string): void {
    this.messageService.add({ severity, summary, detail, life: 4000 });
  }

  protected formatMontant(min: number, max: number): string {
    const fmt = (n: number): string => {
      if (n >= 1_000_000_000) return `${n / 1_000_000_000}Md`;
      if (n >= 1_000_000)     return `${n / 1_000_000}M`;
      if (n >= 1_000)         return `${n / 1_000}K`;
      return `${n}`;
    };
    return `${fmt(min)} - ${fmt(max)}`;
  }
}
