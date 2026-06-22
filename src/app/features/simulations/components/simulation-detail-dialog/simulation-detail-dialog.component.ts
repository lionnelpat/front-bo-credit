import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { SimulationDetail } from '@/app/features/simulations/models/simulation.model';

@Component({
  selector: 'app-simulation-detail-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [DatePipe, DecimalPipe, DialogModule, TagModule, ButtonModule],
  templateUrl: './simulation-detail-dialog.component.html',
  styleUrl: './simulation-detail-dialog.component.scss',
})
export class SimulationDetailDialogComponent {
  readonly simulation = input<SimulationDetail | null>(null);
  readonly visible    = input(false);
  readonly closed     = output<void>();

  onHide(): void {
    this.closed.emit();
  }

  statutSeverity(s: string): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {
    const map: Record<string, 'success' | 'warn' | 'danger' | 'secondary' | 'info'> = {
      SOUMISE: 'info',
      EN_COURS: 'warn',
      TRAITEE: 'success',
      ANNULEE: 'secondary',
    };
    return map[s] ?? 'secondary';
  }

  statutLabel(s: string): string {
    const map: Record<string, string> = {
      SOUMISE: 'Soumise',
      EN_COURS: 'En cours',
      TRAITEE: 'Traitée',
      ANNULEE: 'Annulée',
    };
    return map[s] ?? s;
  }
}
