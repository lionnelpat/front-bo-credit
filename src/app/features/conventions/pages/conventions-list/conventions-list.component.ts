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
import { DatePipe } from '@angular/common';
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
import { TooltipModule } from 'primeng/tooltip';
import { MessageService, MenuItem } from 'primeng/api';
import { ConventionsService } from '@/app/core/services/conventions/conventions.service';
import {
  ConventionResponseDTO,
  ConventionRequestDTO,
  ConventionSummaryDTO,
  ConventionUpdateRequestDTO,
  ConventionSearchParams,
  StatutConvention,
  TypeEmployeur,
} from '../../models/convention.model';
import {
  ConventionFormDialogComponent,
  ConventionSaveEvent,
} from '../../components/convention-form-dialog/convention-form-dialog.component';
import { ConventionDetailDialogComponent } from '../../components/convention-detail-dialog/convention-detail-dialog.component';

interface StatutOption       { label: string; value: StatutConvention | null; }
interface TypeEmployeurOption { label: string; value: TypeEmployeur | null; }

@Component({
  selector: 'app-conventions-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    ButtonModule,
    TableModule,
    TagModule,
    MenuModule,
    ToastModule,
    SelectModule,
    InputTextModule,
    PaginatorModule,
    TooltipModule,
    ConventionFormDialogComponent,
    ConventionDetailDialogComponent,
  ],
  providers: [MessageService],
  templateUrl: './conventions-list.component.html',
  styleUrl: './conventions-list.component.scss',
})
export class ConventionsListComponent implements OnInit {
  private readonly service        = inject(ConventionsService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef     = inject(DestroyRef);

  // ── État ───────────────────────────────────────────────────────────────────
  readonly items      = signal<ConventionSummaryDTO[]>([]);
  readonly loading    = signal(true);
  readonly totalItems = signal(0);
  readonly page       = signal(0);
  readonly pageSize   = signal(10);
  readonly pageStart  = computed(() => this.page() * this.pageSize() + 1);
  readonly pageEnd    = computed(() => Math.min(this.page() * this.pageSize() + this.pageSize(), this.totalItems()));

  // ── Dialog formulaire ──────────────────────────────────────────────────────
  readonly formVisible        = signal(false);
  readonly selectedConvention = signal<ConventionResponseDTO | null>(null);
  readonly formDialog         = viewChild(ConventionFormDialogComponent);

  // ── Dialog détail ──────────────────────────────────────────────────────────
  readonly detailVisible    = signal(false);
  readonly detailConvention = signal<ConventionResponseDTO | null>(null);

  // ── Menu contextuel ────────────────────────────────────────────────────────
  readonly actionMenuItems = signal<MenuItem[]>([]);
  private _menuTarget: ConventionSummaryDTO | null = null;

  // ── Filtres ────────────────────────────────────────────────────────────────
  readonly statutOptions: StatutOption[] = [
    { label: 'Tous les statuts',  value: null                   },
    { label: 'En attente',        value: 'EN_ATTENTE_VALIDATION' },
    { label: 'Active',            value: 'ACTIVE'               },
    { label: 'Rejetée',           value: 'REJETEE'              },
    { label: 'Suspendue',         value: 'SUSPENDUE'            },
    { label: 'Expirée',           value: 'EXPIREE'              },
    { label: 'Archivée',          value: 'ARCHIVE'              },
  ];

  readonly typeEmployeurOptions: TypeEmployeurOption[] = [
    { label: 'Tous les types', value: null         },
    { label: 'Public',         value: 'PUBLIC'     },
    { label: 'Privé',          value: 'PRIVE'      },
    { label: 'Parapublic',     value: 'PARAPUBLIC' },
    { label: 'ONG',            value: 'ONG'        },
  ];

  readonly searchForm = new FormGroup({
    q:             new FormControl('', { nonNullable: true }),
    statut:        new FormControl<StatutConvention | null>(null),
    typeEmployeur: new FormControl<TypeEmployeur | null>(null),
  });

  // ── Init ───────────────────────────────────────────────────────────────────
  ngOnInit(): void {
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
      error: () => { this.loading.set(false); this._toast('error', 'Erreur', 'Impossible de charger les conventions'); },
    });
    this.searchForm.updateValueAndValidity({ emitEvent: true });
  }

  private _buildParams(
    v: Partial<{ q: string; statut: StatutConvention | null; typeEmployeur: TypeEmployeur | null }>,
    page: number,
  ): ConventionSearchParams {
    return {
      q:             v.q             || undefined,
      statut:        v.statut        ?? undefined,
      typeEmployeur: v.typeEmployeur ?? undefined,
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
    this.searchForm.reset({ q: '', statut: null, typeEmployeur: null });
  }

  get hasActiveFilters(): boolean {
    const v = this.searchForm.getRawValue();
    return !!(v.q || v.statut || v.typeEmployeur);
  }

  // ── Formulaire ─────────────────────────────────────────────────────────────
  openCreateForm(): void {
    this.selectedConvention.set(null);
    this.formVisible.set(true);
  }

  openDetail(item: ConventionSummaryDTO): void {
    this.service.getById(item.id).subscribe({
      next:  (conv) => { this.detailConvention.set(conv); this.detailVisible.set(true); },
      error: () => this._toast('error', 'Erreur', 'Impossible de charger la convention'),
    });
  }

  closeDetail(): void { this.detailVisible.set(false); this.detailConvention.set(null); }

  openEditFromDetail(conv: ConventionResponseDTO): void {
    this.closeDetail();
    this.selectedConvention.set(conv);
    this.formVisible.set(true);
  }

  openEditForm(item: ConventionSummaryDTO): void {
    this.service.getById(item.id).subscribe({
      next:  (conv) => { this.selectedConvention.set(conv); this.formVisible.set(true); },
      error: () => this._toast('error', 'Erreur', 'Impossible de charger la convention'),
    });
  }

  closeForm(): void { this.formVisible.set(false); this.selectedConvention.set(null); }

  onSaved(event: ConventionSaveEvent): void {
    const dialog = this.formDialog();

    if (event.mode === 'create') {
      this.service.create(event.payload as ConventionRequestDTO).subscribe({
        next: (created) => {
          dialog?.setLoading(false);
          this.items.update((list) => [this._toSummary(created), ...list]);
          this.totalItems.update((n) => n + 1);
          this._toast('success', 'Convention soumise', 'Convention créée et soumise pour validation');
          this.closeForm();
        },
        error: (err: HttpErrorResponse) => {
          const msg = err.status === 409
            ? 'Une convention active existe déjà pour cet employeur.'
            : (err.error?.message ?? 'Une erreur est survenue');
          dialog?.setError(msg);
        },
      });
    } else {
      this.service.update(event.id, event.payload as ConventionUpdateRequestDTO).subscribe({
        next: (updated) => {
          dialog?.setLoading(false);
          this.items.update((list) => list.map((c) => c.id === updated.id ? this._toSummary(updated) : c));
          this._toast('success', 'Convention mise à jour', 'Les modifications ont été enregistrées');
          this.closeForm();
        },
        error: (err: HttpErrorResponse) => dialog?.setError(err.error?.message ?? 'Une erreur est survenue'),
      });
    }
  }

  // ── Menu contextuel ────────────────────────────────────────────────────────
  openActionMenu(event: Event, item: ConventionSummaryDTO, menu: unknown): void {
    this._menuTarget = item;
    const items: MenuItem[] = [
      { label: 'Modifier', icon: 'pi pi-pencil', command: () => this.openEditForm(this._menuTarget!) },
      { separator: true },
    ];

    const { statut } = item;
    if (statut === 'EN_ATTENTE_VALIDATION') {
      items.push({ label: 'Valider',   icon: 'pi pi-check-circle', styleClass: 'success-item',
        command: () => this._changerStatut(this._menuTarget!, 'ACTIVE') });
      items.push({ label: 'Rejeter',   icon: 'pi pi-times-circle', styleClass: 'danger-item',
        command: () => this._changerStatut(this._menuTarget!, 'REJETEE') });
    } else if (statut === 'ACTIVE') {
      items.push({ label: 'Suspendre', icon: 'pi pi-pause-circle', styleClass: 'warn-item',
        command: () => this._changerStatut(this._menuTarget!, 'SUSPENDUE') });
    } else if (statut === 'SUSPENDUE') {
      items.push({ label: 'Réactiver', icon: 'pi pi-check-circle', styleClass: 'success-item',
        command: () => this._changerStatut(this._menuTarget!, 'ACTIVE') });
    }
    if (statut !== 'ARCHIVE' && statut !== 'REJETEE') {
      items.push({ label: 'Archiver', icon: 'pi pi-ban', styleClass: 'danger-item',
        command: () => this._changerStatut(this._menuTarget!, 'ARCHIVE') });
    }

    this.actionMenuItems.set(items);
    (menu as { toggle: (e: Event) => void }).toggle(event);
  }

  private _changerStatut(item: ConventionSummaryDTO, statut: StatutConvention): void {
    const prev = item.statut;
    this.items.update((list) => list.map((c) => c.id === item.id ? { ...c, statut } : c));
    this.service.changerStatut(item.id, statut).subscribe({
      next: () => this._toast('success', 'Statut mis à jour', `${item.raisonSociale} → ${this.statutLabel(statut)}`),
      error: (err: HttpErrorResponse) => {
        this.items.update((list) => list.map((c) => c.id === item.id ? { ...c, statut: prev } : c));
        this._toast('error', 'Erreur', err.error?.message ?? 'Impossible de modifier le statut');
      },
    });
  }

  // ── Helpers affichage ──────────────────────────────────────────────────────
  statutSeverity(s: StatutConvention): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    const map: Record<StatutConvention, 'success' | 'warn' | 'danger' | 'secondary' | 'info'> = {
      ACTIVE:               'success',
      EN_ATTENTE_VALIDATION: 'info',
      SUSPENDUE:            'warn',
      REJETEE:              'danger',
      EXPIREE:              'secondary',
      ARCHIVE:              'secondary',
    };
    return map[s] ?? 'secondary';
  }

  statutLabel(s: StatutConvention): string {
    const map: Record<StatutConvention, string> = {
      ACTIVE:               'Active',
      EN_ATTENTE_VALIDATION: 'En attente',
      SUSPENDUE:            'Suspendue',
      REJETEE:              'Rejetée',
      EXPIREE:              'Expirée',
      ARCHIVE:              'Archivée',
    };
    return map[s] ?? s;
  }

  typeEmployeurLabel(t: TypeEmployeur): string {
    return ({ PUBLIC: 'Public', PRIVE: 'Privé', PARAPUBLIC: 'Parapublic', ONG: 'ONG' } as const)[t] ?? t;
  }

  private _toSummary(c: ConventionResponseDTO): ConventionSummaryDTO {
    return {
      id:               c.id,
      indiceClient:     c.indiceClient,
      raisonSociale:    c.raisonSociale,
      typeEmployeur:    c.typeEmployeur,
      creditCode:       c.creditCode,
      creditLibelle:    c.creditLibelle,
      statut:           c.statut,
      dateDebutValidite: c.dateDebutValidite,
      dateFinValidite:  c.dateFinValidite,
    };
  }

  private _toast(severity: string, summary: string, detail: string): void {
    this.messageService.add({ severity, summary, detail, life: 5000 });
  }
}
