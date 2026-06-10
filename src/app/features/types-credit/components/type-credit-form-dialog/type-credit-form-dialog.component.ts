import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  OnInit,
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
import { TextareaModule } from 'primeng/textarea';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TypeCredit, TypeCreditPayload } from '../../models/type-credit.model';
import { Pays, PaysService } from '@/app/core/services/pays/pays.service';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';

export type DialogMode = 'create' | 'edit';

interface TypeCreditForm {
  libelle: FormControl<string>;
  code: FormControl<string>;
  codePays: FormControl<string>;
  description: FormControl<string>;
  tauxNominalMin: FormControl<number | null>;
  tauxNominalMax: FormControl<number | null>;
  montantMin: FormControl<number | null>;
  montantMax: FormControl<number | null>;
  dureeMinMois: FormControl<number | null>;
  dureeMaxMois: FormControl<number | null>;
}

@Component({
  selector: 'app-type-credit-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    MessageModule,
    SelectModule,
  ],
  templateUrl: './type-credit-form-dialog.component.html',
  styleUrl: './type-credit-form-dialog.component.scss',
})
export class TypeCreditFormDialogComponent implements OnInit {
  private readonly paysService = inject(PaysService);

  readonly typeCredit = input<TypeCredit | null>(null);
  readonly visible = input<boolean>(false);

  readonly closed = output<void>();
  readonly saved = output<{ payload: TypeCreditPayload; actif: boolean }>();

  readonly mode = signal<DialogMode>('create');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly paysOptions = signal<Pays[]>([]);
  readonly paysLoading = signal(false);

  readonly form = new FormGroup<TypeCreditForm>({
    libelle: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50)],
    }),
    codePays: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    description: new FormControl('', { nonNullable: true }),
    tauxNominalMin: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    tauxNominalMax: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    montantMin: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    montantMax: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    dureeMinMois: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),
    dureeMaxMois: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),
  });

  // Réagit à chaque changement de l'input typeCredit (ouverture create ou edit)
  constructor() {
    effect(() => {
      const tc = this.typeCredit();
      if (tc) {
        this.mode.set('edit');
        this.form.patchValue({
          libelle: tc.libelle,
          code: tc.code,
          codePays: tc.codePays,
          description: tc.description ?? '',
          tauxNominalMin: tc.tauxNominalMin,
          tauxNominalMax: tc.tauxNominalMax,
          montantMin: tc.montantMin,
          montantMax: tc.montantMax,
          dureeMinMois: tc.dureeMinMois,
          dureeMaxMois: tc.dureeMaxMois,
        });
      } else {
        this.mode.set('create');
        this.form.reset();
        this.errorMessage.set(null);
      }
    });
  }

  get title(): string {
    return this.mode() === 'create'
      ? 'Nouveau type de crédit'
      : 'Modifier le type de crédit';
  }

  get subtitle(): string {
    return this.mode() === 'create'
      ? 'Créez et paramétrez de nouveaux types de crédits'
      : 'Modifiez les paramètres du type de crédit';
  }

  ngOnInit(): void {
    this._loadPays();
  }

  private _loadPays(): void {
    this.paysLoading.set(true);
    this.paysService.getAll().subscribe({
      next: (pays) => {
        this.paysOptions.set(pays);
        this.paysLoading.set(false);
      },
      error: () => this.paysLoading.set(false),
    });
  }

  getFlag(codePays: string): string {
    return getFlagEmoji(codePays);
  }

  onClose(): void {
    this.closed.emit();
  }

  private buildPayload(actif: boolean): TypeCreditPayload {
    const v = this.form.getRawValue();
    return {
      code: v.code,
      codePays: v.codePays,
      libelle: v.libelle,
      description: v.description || undefined,
      actif,
      montantMin: v.montantMin!,
      montantMax: v.montantMax!,
      dureeMinMois: v.dureeMinMois!,
      dureeMaxMois: v.dureeMaxMois!,
      tauxNominalMin: v.tauxNominalMin!,
      tauxNominalMax: v.tauxNominalMax!,
    };
  }

  submit(actif: boolean): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    this.saved.emit({ payload: this.buildPayload(actif), actif });
  }

  setError(message: string): void {
    this.errorMessage.set(message);
    this.loading.set(false);
  }

  setLoading(value: boolean): void {
    this.loading.set(value);
  }
}
