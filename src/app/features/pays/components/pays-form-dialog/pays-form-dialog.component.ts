import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { Pays, PaysPayload } from '@/app/core/services/pays/pays.service';

export type DialogMode = 'create' | 'edit';

interface PaysForm {
  codePays: FormControl<string>;
  libelle: FormControl<string>;
  devise: FormControl<string>;
  tauxTva: FormControl<number | null>;
  tauxUsureMax: FormControl<number | null>;
  actif: FormControl<boolean>;
}

@Component({
  selector: 'app-pays-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    InputTextModule,
    MessageModule,
    ToggleSwitchModule,
  ],
  templateUrl: './pays-form-dialog.component.html',
  styleUrl: './pays-form-dialog.component.scss',
})
export class PaysFormDialogComponent {
  readonly pays    = input<Pays | null>(null);
  readonly visible = input<boolean>(false);

  readonly closed = output<void>();
  readonly saved  = output<PaysPayload>();

  readonly mode         = signal<DialogMode>('create');
  readonly loading      = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = new FormGroup<PaysForm>({
    codePays: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(3)],
    }),
    libelle: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    devise: new FormControl('XOF', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(10)],
    }),
    tauxTva: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    tauxUsureMax: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    actif: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const p = this.pays();
      if (p) {
        this.mode.set('edit');
        this.form.patchValue({
          codePays: p.codePays,
          libelle: p.libelle,
          devise: p.devise,
          tauxTva: p.tauxTva,
          tauxUsureMax: p.tauxUsureMax,
          actif: p.actif,
        });
      } else {
        this.mode.set('create');
        this.form.reset({ codePays: '', libelle: '', devise: 'XOF', tauxTva: null, tauxUsureMax: null, actif: true });
        this.errorMessage.set(null);
      }
    });
  }

  get title(): string {
    return this.mode() === 'create' ? 'Nouveau pays' : 'Modifier le pays';
  }

  get subtitle(): string {
    return this.mode() === 'create'
      ? 'Ajoutez un pays et ses paramètres financiers'
      : 'Modifiez les paramètres du pays';
  }

  onClose(): void {
    this.closed.emit();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    const v = this.form.getRawValue();
    this.saved.emit({
      codePays: v.codePays.toUpperCase(),
      libelle: v.libelle,
      devise: v.devise.toUpperCase(),
      tauxTva: v.tauxTva!,
      tauxUsureMax: v.tauxUsureMax!,
      actif: v.actif,
    });
  }

  setError(message: string): void {
    this.errorMessage.set(message);
    this.loading.set(false);
  }

  setLoading(value: boolean): void {
    this.loading.set(value);
  }
}
