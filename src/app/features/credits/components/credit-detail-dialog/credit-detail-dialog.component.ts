import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';
import { CreditConfig, StatutCredit } from '../../models/credit.model';

@Component({
  selector: 'app-credit-detail-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DialogModule, ButtonModule, TagModule, DividerModule],
  templateUrl: './credit-detail-dialog.component.html',
  standalone: true
})
export class CreditDetailDialogComponent {
  readonly credit  = input<CreditConfig | null>(null);
  readonly visible = input(false);
  readonly closed  = output<void>();
  readonly edit    = output<void>();

  close(): void    { this.closed.emit(); }
  openEdit(): void { this.edit.emit(); }

  getFlag(code: string | null): string { return code ? getFlagEmoji(code) : '—'; }

  statutSeverity(s: StatutCredit): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    return ({ ACTIF: 'success', EN_TEST: 'info', SUSPENDU: 'warn', ARCHIVE: 'danger', BROUILLON: 'secondary' } as const)[s] ?? 'secondary';
  }

  statutLabel(s: StatutCredit): string {
    return ({ ACTIF: 'Actif', EN_TEST: 'En test', SUSPENDU: 'Suspendu', ARCHIVE: 'Archivé', BROUILLON: 'Brouillon' } as const)[s] ?? s;
  }

  fmt(value: number | null, suffix = ''): string {
    if (value == null) return '—';
    return `${value.toLocaleString('fr-FR')}${suffix}`;
  }
}
