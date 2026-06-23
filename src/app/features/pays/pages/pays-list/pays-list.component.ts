import {
  ChangeDetectionStrategy,
  Component,
  computed,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { Pays, PaysPayload, PaysService } from '@/app/core/services/pays/pays.service';
import { PaysFormDialogComponent } from '../../components/pays-form-dialog/pays-form-dialog.component';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';

@Component({
  selector: 'app-pays-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FormsModule,
    ButtonModule,
    TableModule,
    ToggleSwitchModule,
    ToastModule,
    PaginatorModule,
    PaysFormDialogComponent,
  ],
  providers: [MessageService],
  templateUrl: './pays-list.component.html',
  styleUrl: './pays-list.component.scss',
})
export class PaysListComponent implements OnInit {
  private readonly service        = inject(PaysService);
  private readonly messageService = inject(MessageService);

  // ── État liste ─────────────────────────────────────────────────────────────
  readonly items      = signal<Pays[]>([]);
  readonly loading    = signal(true);
  readonly totalItems = signal(0);
  readonly page       = signal(0);
  readonly pageSize   = signal(20);
  readonly pageStart  = computed(() => this.totalItems() === 0 ? 0 : this.page() * this.pageSize() + 1);
  readonly pageEnd    = computed(() => Math.min(this.page() * this.pageSize() + this.pageSize(), this.totalItems()));

  // ── Dialog ─────────────────────────────────────────────────────────────────
  readonly dialogVisible = signal(false);
  readonly selectedItem  = signal<Pays | null>(null);
  readonly formDialog    = viewChild(PaysFormDialogComponent);

  ngOnInit(): void {
    this._reload();
  }

  private _reload(): void {
    this.loading.set(true);
    this.service.search(this.page(), this.pageSize()).subscribe({
      next: (p) => {
        this.items.set(p.content);
        this.totalItems.set(p.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les pays' });
      },
    });
  }

  onPageChange(event: PaginatorState): void {
    const newPage = Math.floor((event.first ?? 0) / (event.rows ?? this.pageSize()));
    this.page.set(newPage);
    this.pageSize.set(event.rows ?? this.pageSize());
    this._reload();
  }

  openCreateDialog(): void {
    this.selectedItem.set(null);
    this.dialogVisible.set(true);
  }

  openEditDialog(item: Pays): void {
    this.selectedItem.set(item);
    this.dialogVisible.set(true);
  }

  closeDialog(): void {
    this.dialogVisible.set(false);
    this.selectedItem.set(null);
  }

  onSaved(payload: PaysPayload): void {
    const dialog = this.formDialog();
    dialog?.setLoading(true);

    const selected = this.selectedItem();
    const request$ = selected
      ? this.service.update(selected.id, payload)
      : this.service.create(payload);

    request$.subscribe({
      next: (result) => {
        dialog?.setLoading(false);
        const isEdit = !!selected;
        this.messageService.add({
          severity: 'success',
          summary: 'Succès',
          detail: isEdit ? 'Pays modifié avec succès' : 'Pays créé avec succès',
        });
        if (isEdit) {
          this.items.update((list) => list.map((p) => (p.id === result.id ? result : p)));
        } else {
          this.items.update((list) => [...list, result]);
          this.totalItems.update((n) => n + 1);
        }
        this.closeDialog();
      },
      error: (err: HttpErrorResponse) => {
        const message = err.error?.message ?? "Une erreur inattendue s'est produite";
        dialog?.setError(message);
      },
    });
  }

  toggleActif(item: Pays, newValue: boolean): void {
    this.items.update((list) => list.map((p) => (p.id === item.id ? { ...p, actif: newValue } : p)));
    this.service.update(item.id, {
      codePays: item.codePays,
      libelle: item.libelle,
      devise: item.devise,
      tauxTva: item.tauxTva,
      tauxUsureMax: item.tauxUsureMax,
      actif: newValue,
    }).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: newValue ? 'Activation' : 'Désactivation',
          detail: `${item.libelle} ${newValue ? 'activé' : 'désactivé'} avec succès`,
        });
      },
      error: (err: HttpErrorResponse) => {
        this.items.update((list) => list.map((p) => (p.id === item.id ? { ...p, actif: !newValue } : p)));
        const message = err.error?.message ?? 'Impossible de modifier le statut';
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: message });
      },
    });
  }

  getFlag(codePays: string): string {
    return getFlagEmoji(codePays);
  }
}
