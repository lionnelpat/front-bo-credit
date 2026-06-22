import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { ConventionResponseDTO, StatutConvention } from '../../models/convention.model';

@Component({
  selector: 'app-convention-detail-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [DatePipe, DialogModule, ButtonModule, TagModule, TooltipModule, DividerModule],
  templateUrl: './convention-detail-dialog.component.html',
  styleUrl: './convention-detail-dialog.component.scss',
})
export class ConventionDetailDialogComponent {
  readonly convention = input<ConventionResponseDTO | null>(null);
  readonly visible    = input(false);
  readonly closed     = output<void>();
  readonly editRequested = output<ConventionResponseDTO>();

  readonly title = computed(() => this.convention()?.raisonSociale ?? 'Détail convention');

  close(): void { this.closed.emit(); }

  requestEdit(): void {
    const conv = this.convention();
    if (conv) this.editRequested.emit(conv);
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

  typeEmployeurLabel(t: string): string {
    return ({ PUBLIC: 'Public', PRIVE: 'Privé', PARAPUBLIC: 'Parapublic', ONG: 'ONG' } as Record<string, string>)[t] ?? t;
  }

  formatPercent(v: number | null | undefined): string {
    if (v == null) return '—';
    return `${v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} %`;
  }

  formatAmount(v: number | null | undefined): string {
    if (v == null) return '—';
    return `${v.toLocaleString('fr-FR')} FCFA`;
  }
}
