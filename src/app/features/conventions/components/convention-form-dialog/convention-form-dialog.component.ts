import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter, switchMap, catchError, EMPTY } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { DividerModule } from 'primeng/divider';
import { ConventionsService } from '@/app/core/services/conventions/conventions.service';
import { CreditConfigsService } from '@/app/core/services/credit-configs/credit-configs.service';
import {
  ClientVerificationDTO,
  ConventionRequestDTO,
  ConventionResponseDTO,
  ConventionUpdateRequestDTO,
  TypeEmployeur,
} from '../../models/convention.model';

export type ConventionSaveEvent =
  | { mode: 'create'; payload: ConventionRequestDTO }
  | { mode: 'edit'; payload: ConventionUpdateRequestDTO; id: string };

interface SelectOption<T> { label: string; value: T; }

const dateFinValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const debut = group.get('dateDebutValidite')?.value as Date | null;
  const fin   = group.get('dateFinValidite')?.value as Date | null;
  if (!debut || !fin) return null;
  return fin <= debut ? { dateFinAvantDebut: true } : null;
};

const dureeValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const min = group.get('dureeMin')?.value as number | null;
  const max = group.get('dureeMax')?.value as number | null;
  if (min == null || max == null) return null;
  return min > max ? { dureeMinSupMax: true } : null;
};

@Component({
  selector: 'app-convention-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    SelectModule,
    DatePickerModule,
    DividerModule,
  ],
  templateUrl: './convention-form-dialog.component.html',
  styleUrl: './convention-form-dialog.component.scss',
})
export class ConventionFormDialogComponent implements OnInit {
  private readonly service             = inject(ConventionsService);
  private readonly creditConfigService = inject(CreditConfigsService);
  private readonly destroyRef          = inject(DestroyRef);

  readonly convention = input<ConventionResponseDTO | null>(null);
  readonly visible    = input(false);
  readonly closed     = output<void>();
  readonly saved      = output<ConventionSaveEvent>();

  readonly saving           = signal(false);
  readonly errorMessage     = signal<string | null>(null);
  readonly tauxAvertissement = signal(false);
  readonly tauxMessage       = signal<string | null>(null);

  // Vérification indice client
  readonly checkingIndice  = signal(false);
  readonly clientInfo      = signal<ClientVerificationDTO | null>(null);
  readonly indiceValide    = signal<boolean | null>(null);

  // Options dropdowns
  readonly creditOptions = signal<SelectOption<string>[]>([]);

  readonly typeEmployeurOptions: SelectOption<TypeEmployeur>[] = [
    { label: 'Public',      value: 'PUBLIC'     },
    { label: 'Privé',       value: 'PRIVE'      },
    { label: 'Parapublic',  value: 'PARAPUBLIC' },
    { label: 'ONG',         value: 'ONG'        },
  ];

  readonly today = new Date();

  readonly form = new FormGroup(
    {
      // Identification employeur (création uniquement)
      indiceClient:      new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
      typeEmployeur:     new FormControl<TypeEmployeur | null>(null, Validators.required),

      // Crédit associé
      creditConfigId:    new FormControl<string | null>(null, Validators.required),

      // Conditions financières
      tauxHt:            new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
      apport:            new FormControl<number | null>(null, [Validators.min(0), Validators.max(100)]),
      financement:       new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
      fraisDossier:      new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(100)]),
      quotite:           new FormControl<number | null>(null, [Validators.min(0), Validators.max(100)]),

      // Durée
      dureeMin:          new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
      dureeMax:          new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),

      // Validité
      dateDebutValidite: new FormControl<Date | null>(null, Validators.required),
      dateFinValidite:   new FormControl<Date | null>(null),

      // Observations
      observations:      new FormControl<string | null>(null, Validators.maxLength(1000)),
    },
    { validators: [dateFinValidator, dureeValidator] },
  );

  get isEditMode(): boolean { return this.convention() !== null; }

  constructor() {
    effect(() => {
      const conv = this.convention();
      untracked(() => {
        this.errorMessage.set(null);
        this.saving.set(false);
        this.tauxAvertissement.set(false);
        this.tauxMessage.set(null);
        this.clientInfo.set(null);
        this.indiceValide.set(null);
      });

      if (conv) {
        this.form.patchValue({
          typeEmployeur:     conv.typeEmployeur,
          creditConfigId:    conv.creditConfigId,
          tauxHt:            conv.tauxHt,
          apport:            conv.apport,
          financement:       conv.financement,
          fraisDossier:      conv.fraisDossier,
          quotite:           conv.quotite,
          dureeMin:          conv.dureeMin,
          dureeMax:          conv.dureeMax,
          dateDebutValidite: conv.dateDebutValidite ? new Date(conv.dateDebutValidite) : null,
          dateFinValidite:   conv.dateFinValidite   ? new Date(conv.dateFinValidite)   : null,
          observations:      conv.observations,
        }, { emitEvent: false });
        this.form.get('indiceClient')?.disable();
        untracked(() => {
          this.indiceValide.set(true);
          this.clientInfo.set({
            indiceClient:   conv.indiceClient,
            raisonSociale:  conv.raisonSociale,
            secteurActivite: conv.secteurActivite,
            existe: true,
          });
          if (conv.avertissementTaux) {
            this.tauxAvertissement.set(true);
            this.tauxMessage.set(conv.messageAvertissement);
          }
        });
      } else {
        this.form.reset();
        this.form.get('indiceClient')?.enable();
      }
    });
  }

  ngOnInit(): void {
    this._loadCreditOptions();
    this._watchIndiceClient();
    this._watchCreditSelection();
  }

  private _loadCreditOptions(): void {
    this.creditConfigService.search({ size: 200 }).subscribe({
      next: (page) => {
        this.creditOptions.set(
          page.content.map((c) => ({ label: `${c.code} — ${c.libelle}`, value: c.id }))
        );
      },
    });
  }

  private _watchCreditSelection(): void {
    this.form.get('creditConfigId')!.valueChanges.pipe(
      distinctUntilChanged(),
      filter((id): id is string => !!id),
      switchMap((id) => this.creditConfigService.getById(id)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((config) => {
      this.form.patchValue({
        tauxHt:      config.tauxStandard ?? null,
        financement: config.montantMax   ?? null,
        dureeMin:    config.dureeMin     ?? null,
        dureeMax:    config.dureeMax     ?? null,
        quotite:     33.33,
      });
    });
  }

  private _watchIndiceClient(): void {
    this.form.get('indiceClient')!.valueChanges.pipe(
      debounceTime(500),
      distinctUntilChanged(),
      switchMap((val) => {
        const indice = (val ?? '').trim();
        if (!indice) {
          this.indiceValide.set(null);
          this.clientInfo.set(null);
          this.checkingIndice.set(false);
          return EMPTY;
        }
        this.checkingIndice.set(true);
        this.indiceValide.set(null);
        this.clientInfo.set(null);
        this.errorMessage.set(null);
        return this.service.verifierIndiceClient(indice).pipe(
          catchError((err: HttpErrorResponse) => {
            this.checkingIndice.set(false);
            this.indiceValide.set(false);
            this.errorMessage.set(
              err.status === 409
                ? 'Une convention active existe déjà pour cet employeur.'
                : 'Erreur lors de la vérification de l\'indice client.'
            );
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((info) => {
      this.checkingIndice.set(false);
      if (!info.existe) {
        this.indiceValide.set(false);
        this.errorMessage.set('Indice client introuvable dans le core banking.');
        return;
      }
      this.indiceValide.set(true);
      this.clientInfo.set(info);
      this.errorMessage.set(null);
    });
  }

  setLoading(v: boolean): void { this.saving.set(v); }
  setError(msg: string): void  { this.errorMessage.set(msg); this.saving.set(false); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    if (!this.isEditMode && !this.indiceValide()) return;
    this.saving.set(true);
    this.errorMessage.set(null);

    const conv = this.convention();
    if (conv) {
      this.saved.emit({ mode: 'edit', id: conv.id, payload: this._buildUpdatePayload() });
    } else {
      this.saved.emit({ mode: 'create', payload: this._buildCreatePayload() });
    }
  }

  close(): void { this.closed.emit(); }

  private _toIso(d: Date | null | undefined): string | null {
    return d ? d.toISOString().split('T')[0] : null;
  }

  private _buildCreatePayload(): ConventionRequestDTO {
    const v = this.form.getRawValue();
    return {
      indiceClient:      v.indiceClient,
      typeEmployeur:     v.typeEmployeur!,
      creditConfigId:    v.creditConfigId!,
      dureeMin:          v.dureeMin!,
      dureeMax:          v.dureeMax!,
      tauxHt:            v.tauxHt!,
      apport:            v.apport,
      financement:       v.financement!,
      fraisDossier:      v.fraisDossier!,
      quotite:           v.quotite,
      dateDebutValidite: this._toIso(v.dateDebutValidite)!,
      dateFinValidite:   this._toIso(v.dateFinValidite),
      observations:      v.observations,
    };
  }

  private _buildUpdatePayload(): ConventionUpdateRequestDTO {
    const v = this.form.getRawValue();
    return {
      typeEmployeur:     v.typeEmployeur!,
      creditConfigId:    v.creditConfigId!,
      dureeMin:          v.dureeMin!,
      dureeMax:          v.dureeMax!,
      tauxHt:            v.tauxHt!,
      apport:            v.apport,
      financement:       v.financement!,
      fraisDossier:      v.fraisDossier!,
      quotite:           v.quotite,
      dateDebutValidite: this._toIso(v.dateDebutValidite)!,
      dateFinValidite:   this._toIso(v.dateFinValidite),
      observations:      v.observations,
    };
  }
}
