import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { MenuModule } from 'primeng/menu';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageService, ConfirmationService, MenuItem } from 'primeng/api';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { TypeCredit, TypeCreditPayload, TypeCreditSearchParams } from '../../models/type-credit.model';
import { TypesCreditService } from '../../../../core/services/types-credit/types-credit.service';
import { TypeCreditFormDialogComponent } from '../../components/type-credit-form-dialog/type-credit-form-dialog.component';
import { PaysService, Pays } from '@/app/core/services/pays/pays.service';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';

interface StatutOption {
  label: string;
  value: boolean | null;
}

@Component({
  selector: 'app-types-credit-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    TableModule,
    ToggleSwitchModule,
    MenuModule,
    ToastModule,
    ConfirmDialogModule,
    InputTextModule,
    SelectModule,
    PaginatorModule,
    TypeCreditFormDialogComponent,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './types-credit-list.component.html',
  styleUrl: './types-credit-list.component.scss',
})
export class TypesCreditListComponent implements OnInit {
  private readonly service      = inject(TypesCreditService);
  private readonly paysService  = inject(PaysService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly destroyRef   = inject(DestroyRef);

  // ── État liste ─────────────────────────────────────────────────────────────
  readonly items        = signal<TypeCredit[]>([]);
  readonly loading      = signal(true);
  readonly totalItems   = signal(0);
  readonly page         = signal(0);
  readonly pageSize     = signal(10);
  readonly pageStart    = computed(() => this.page() * this.pageSize() + 1);
  readonly pageEnd      = computed(() => Math.min(this.page() * this.pageSize() + this.pageSize(), this.totalItems()));

  // ── Dialog ─────────────────────────────────────────────────────────────────
  readonly dialogVisible  = signal(false);
  readonly selectedItem   = signal<TypeCredit | null>(null);
  readonly formDialog     = viewChild(TypeCreditFormDialogComponent);

  // ── Menu actions ───────────────────────────────────────────────────────────
  readonly actionMenuItems = signal<MenuItem[]>([]);
  private _currentActionItem: TypeCredit | null = null;

  // ── Recherche ──────────────────────────────────────────────────────────────
  readonly paysOptions = signal<Pays[]>([]);

  readonly statutOptions: StatutOption[] = [
    { label: 'Tous',     value: null },
    { label: 'Actifs',   value: true },
    { label: 'Inactifs', value: false },
  ];

  readonly searchForm = new FormGroup({
    libelle:       new FormControl('',   { nonNullable: true }),
    codePays:      new FormControl('',   { nonNullable: true }),
    actif:         new FormControl<boolean | null>(null),
  });

  // ── Init ───────────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this._loadPays();
    this._initSearch();
  }

  private _loadPays(): void {
    this.paysService.getAll().subscribe({
      next: (list) => this.paysOptions.set(list),
    });
  }

  private _initSearch(): void {
    this.searchForm.valueChanges.pipe(
      debounceTime(350),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      switchMap((values) => {
        this.loading.set(true);
        this.page.set(0);
        return this.service.search(this._buildParams(values, 0));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (page) => {
        this.items.set(page.content);
        this.totalItems.set(page.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger les types de crédit',
        });
      },
    });

    // Déclencher la recherche initiale (chargement de la liste complète)
    this.searchForm.updateValueAndValidity({ emitEvent: true });
  }

  onPageChange(event: PaginatorState): void {
    const newPage = Math.floor((event.first ?? 0) / (event.rows ?? this.pageSize()));
    this.page.set(newPage);
    this.loading.set(true);
    this.service.search(this._buildParams(this.searchForm.getRawValue(), newPage)).subscribe({
      next: (p) => { this.items.set(p.content); this.totalItems.set(p.totalElements); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  private _buildParams(values: Partial<{ libelle: string; codePays: string; actif: boolean | null }>, page = 0): TypeCreditSearchParams {
    return {
      libelle:  values.libelle  || undefined,
      codePays: values.codePays || undefined,
      actif:    values.actif    ?? undefined,
      page,
      size: this.pageSize(),
    };
  }

  resetSearch(): void {
    this.searchForm.reset({ libelle: '', codePays: '', actif: null });
  }

  get hasActiveFilters(): boolean {
    const v = this.searchForm.getRawValue();
    return !!(v.libelle || v.codePays || v.actif !== null);
  }

  // ── Chargement direct (sans filtre) ────────────────────────────────────────
  loadAll(): void {
    this.loading.set(true);
    this.service.search({}).subscribe({
      next: (page) => {
        this.items.set(page.content);
        this.totalItems.set(page.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: 'Impossible de charger les types de crédit',
        });
      },
    });
  }

  // ── Dialog ─────────────────────────────────────────────────────────────────
  openCreateDialog(): void {
    this.selectedItem.set(null);
    this.dialogVisible.set(true);
  }

  openEditDialog(item: TypeCredit): void {
    this.selectedItem.set(item);
    this.dialogVisible.set(true);
  }

  closeDialog(): void {
    this.dialogVisible.set(false);
    this.selectedItem.set(null);
  }

  onSaved(event: { payload: TypeCreditPayload; actif: boolean }): void {
    const dialog = this.formDialog();
    dialog?.setLoading(true);

    const selected = this.selectedItem();
    const request$ = selected
      ? this.service.update(selected.id, event.payload)
      : this.service.create(event.payload);

    request$.subscribe({
      next: (result) => {
        dialog?.setLoading(false);
        const isEdit = !!selected;
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: isEdit
            ? 'Type de crédit modifié avec succès'
            : 'Type de crédit créé avec succès',
        });
        if (isEdit) {
          this.items.update((list) =>
            list.map((t) => (t.id === result.id ? result : t))
          );
        } else {
          this.items.update((list) => [...list, result]);
          this.totalItems.update((n) => n + 1);
        }
        this.closeDialog();
      },
      error: (err: HttpErrorResponse) => {
        const message = err.error?.message ?? 'Une erreur inattendue s\'est produite';
        dialog?.setError(message);
      },
    });
  }

  // ── Menu contextuel ────────────────────────────────────────────────────────
  openActionMenu(event: Event, item: TypeCredit, menu: any): void {
    this._currentActionItem = item;
    this.actionMenuItems.set([
      {
        label: 'Modifier',
        icon: 'pi pi-pencil',
        command: () => this.openEditDialog(this._currentActionItem!),
      },
      {
        label: 'Supprimer',
        icon: 'pi pi-trash',
        styleClass: 'danger-item',
        command: () => this.confirmDelete(this._currentActionItem!),
      },
    ]);
    menu.toggle(event);
  }

  confirmDelete(item: TypeCredit): void {
    this.confirmationService.confirm({
      message: `Voulez-vous supprimer le type de crédit <strong>${item.libelle}</strong> ?`,
      header: 'Confirmer la suppression',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.deleteItem(item),
    });
  }

  deleteItem(item: TypeCredit): void {
    this.service.delete(item.id).subscribe({
      next: () => {
        this.items.update((list) => list.filter((t) => t.id !== item.id));
        this.totalItems.update((n) => Math.max(0, n - 1));
        this.messageService.add({
          severity: 'success',
          summary: 'Supprimé',
          detail: `${item.libelle} a été supprimé`,
        });
      },
      error: (err: HttpErrorResponse) => {
        const message = err.error?.message ?? 'Impossible de supprimer ce type de crédit';
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: message,
        });
      },
    });
  }

  // ── Toggle statut ──────────────────────────────────────────────────────────
  toggleActif(item: TypeCredit, newValue: boolean): void {
    this.items.update((list) =>
      list.map((t) => (t.id === item.id ? { ...t, actif: newValue } : t))
    );
    this.service.toggleActif(item.id, newValue).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: newValue ? 'Activation' : 'Désactivation',
          detail: `Type de crédit ${newValue ? 'activé' : 'désactivé'} avec succès`,
        });
      },
      error: (err: HttpErrorResponse) => {
        this.items.update((list) =>
          list.map((t) => (t.id === item.id ? { ...t, actif: !newValue } : t))
        );
        const message = err.error?.message ?? 'Impossible de modifier le statut';
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: message,
        });
      },
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  getFlag(codePays: string): string {
    return getFlagEmoji(codePays);
  }

  formatMontant(min: number, max: number): string {
    const fmt = (n: number): string => {
      if (n >= 1_000_000_000) return `${n / 1_000_000_000}Md`;
      if (n >= 1_000_000)     return `${n / 1_000_000}M`;
      if (n >= 1_000)         return `${n / 1_000}K`;
      return `${n}`;
    };
    return `${fmt(min)} - ${fmt(max)}`;
  }
}
