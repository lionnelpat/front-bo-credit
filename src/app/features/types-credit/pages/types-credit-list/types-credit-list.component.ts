import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { MenuModule } from 'primeng/menu';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TagModule } from 'primeng/tag';
import { MessageService, ConfirmationService, MenuItem } from 'primeng/api';
import { TypeCredit, TypeCreditPayload } from '../../models/type-credit.model';
import { TypesCreditService } from '../../../../core/services/types-credit/types-credit.service';
import { TypeCreditFormDialogComponent } from '../../components/type-credit-form-dialog/type-credit-form-dialog.component';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';

@Component({
  selector: 'app-types-credit-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
    TableModule,
    ToggleSwitchModule,
    MenuModule,
    ToastModule,
    ConfirmDialogModule,
    TagModule,
    TypeCreditFormDialogComponent
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './types-credit-list.component.html',
  styleUrl: './types-credit-list.component.scss',
  standalone: true
})
export class TypesCreditListComponent implements OnInit {
  private readonly service = inject(TypesCreditService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly items = signal<TypeCredit[]>([]);
  readonly loading = signal(true);
  readonly dialogVisible = signal(false);
  readonly selectedItem = signal<TypeCredit | null>(null);

  // Menu actions 3 points
  readonly actionMenuItems = signal<MenuItem[]>([]);
  private _currentActionItem: TypeCredit | null = null;

  readonly formDialog = viewChild(TypeCreditFormDialogComponent);

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: (page) => {
        this.items.set(page.content);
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
        }
        this.closeDialog();
      },
      error: (err: HttpErrorResponse) => {
        const message =
          err.error?.message ?? 'Une erreur inattendue s\'est produite';
        dialog?.setError(message);
      },
    });
  }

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
        this.messageService.add({
          severity: 'success',
          summary: 'Supprimé',
          detail: `${item.libelle} a été supprimé`,
        });
      },
      error: (err: HttpErrorResponse) => {
        const message =
          err.error?.message ?? 'Impossible de supprimer ce type de crédit';
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: message,
        });
      },
    });
  }

  toggleActif(item: TypeCredit, newValue: boolean): void {
    // Optimistic update
    this.items.update((list) =>
      list.map((t) => (t.id === item.id ? { ...t, actif: newValue } : t))
    );
    this.service.toggleActif(item.id, newValue).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: newValue ? 'Activation' : 'Désactivation',
          detail: `Type de crédit ${ newValue ? 'activé' :'désactivé'}  avec success ?`,
        });
      },
      error: (err: HttpErrorResponse) => {
        // Rollback on error
        this.items.update((list) =>
          list.map((t) => (t.id === item.id ? { ...t, actif: !newValue } : t))
        );
        const message =
          err.error?.message ?? 'Impossible de modifier le statut';
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: message,
        });
      },
    });
  }

  getFlag(codePays: string): string {
    return getFlagEmoji(codePays);
  }

  formatMontant(min: number, max: number): string {
    const fmt = (n: number): string => {
      if (n >= 1_000_000_000) return `${n / 1_000_000_000}Md`;
      if (n >= 1_000_000) return `${n / 1_000_000}M`;
      if (n >= 1_000) return `${n / 1_000}K`;
      return `${n}`;
    };
    return `${fmt(min)} - ${fmt(max)}`;
  }
}
