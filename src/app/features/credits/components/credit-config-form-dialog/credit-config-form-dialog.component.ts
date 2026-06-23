import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { DividerModule } from 'primeng/divider';
import { CreditsService } from '@/app/core/services/credits/credits.service';
import { PaysService, Pays } from '@/app/core/services/pays/pays.service';
import { TypesCreditService } from '@/app/core/services/types-credit/types-credit.service';
import { TypeCredit } from '@/app/features/types-credit/models/type-credit.model';
import { getFlagEmoji } from '@/app/shared/utils/flag.utils';
import {
  CreditCatalogue,
  CreditConfig,
  CreditConfigCreatePayload,
  CreditConfigParametragePayload,
  MethodeCalcul,
} from '../../models/credit.model';

interface SelectOption<T> { label: string; value: T; }
export type SaveEvent =
  | { mode: 'create'; payload: CreditConfigCreatePayload; activate: boolean }
  | { mode: 'edit';   payload: CreditConfigParametragePayload; activate: boolean };

@Component({
  selector: 'app-credit-config-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    SelectModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    DividerModule,
  ],
  templateUrl: './credit-config-form-dialog.component.html',
  styleUrl: './credit-config-form-dialog.component.scss',
})
export class CreditConfigFormDialogComponent implements OnInit {
  private readonly creditsService = inject(CreditsService);
  private readonly paysService    = inject(PaysService);
  private readonly tcService      = inject(TypesCreditService);

  /** null = mode création, CreditConfig = mode édition */
  readonly creditConfig = input<CreditConfig | null>(null);
  readonly visible      = input(false);
  readonly closed       = output<void>();
  readonly saved        = output<SaveEvent>();

  readonly saving       = signal(false);
  readonly activating   = signal(false);
  readonly syncing      = signal(false);
  readonly optionsReady = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly paysOptions      = signal<Pays[]>([]);
  readonly catalogueOptions = signal<CreditCatalogue[]>([]);
  readonly typesOptions     = signal<SelectOption<string>[]>([]);

  readonly methodeOptions: SelectOption<MethodeCalcul>[] = [
    { label: 'Linéaire',    value: 'AMORTISSEMENT_CONSTANT'  },
    { label: 'Dégressif',   value: 'AMORTISSEMENT_DEGRESSIF' },
    { label: 'In fine',     value: 'IN_FINE'                 },
    { label: 'Par palier',  value: 'PALIERS'                 },
  ];

  readonly form = new FormGroup({
    // Création uniquement
    creditId:      new FormControl<string | null>(null, Validators.required),
    // Commun création + édition
    libelle:       new FormControl<string | null>(null),
    codePays:      new FormControl<string | null>(null, Validators.required),
    typeCreditId:  new FormControl<string | null>(null),
    description:   new FormControl<string | null>(null),
    methodeCalcul: new FormControl<MethodeCalcul | null>(null),
    montantMin:    new FormControl<number | null>(null, Validators.min(0)),
    montantMax:    new FormControl<number | null>(null),
    tauxMin:       new FormControl<number | null>(null, Validators.min(0)),
    tauxMax:       new FormControl<number | null>(null),
    tauxStandard:  new FormControl<number | null>(null),
    dureeMin:      new FormControl<number | null>(null, Validators.min(1)),
    dureeMax:      new FormControl<number | null>(null, Validators.min(1)),
  });

  get isEditMode(): boolean { return this.creditConfig() !== null; }

  constructor() {
    // Un seul effet : se redéclenche si le crédit sélectionné change OU si
    // les listes pays/types finissent de charger après l'ouverture du dialog.
    // Les deux conditions doivent être lues hors de `untracked` pour que
    // l'effet dépende bien d'elles.
    effect(() => {
      const cfg   = this.creditConfig();
      const ready = this.optionsReady();

      untracked(() => {
        this.errorMessage.set(null);
        this.saving.set(false);
        this.activating.set(false);

        if (cfg) {
          this.form.get('creditId')?.disable();
          if (ready) this._patchForm(cfg);
        } else {
          this.form.reset();
          this.form.get('creditId')?.enable();
        }
      });
    });
  }

  ngOnInit(): void {
    this._loadCatalogue();
    this._loadOptions();
  }

  private _loadOptions(): void {
    forkJoin({
      pays: this.paysService.getAll().pipe(catchError(() => of([] as Pays[]))),
      types: this.tcService.getAll().pipe(catchError(() => of({ content: [] as TypeCredit[] }))),
    }).subscribe(({ pays, types }) => {
      this.paysOptions.set(pays);
      this.typesOptions.set(types.content.map((tc: TypeCredit) => ({ label: tc.libelle, value: tc.id })));

      if (!pays.length || !types.content.length) {
        this.errorMessage.set('Impossible de charger les listes pays / types de crédit. Réessayez.');
      }

      // Déclenche l'effet qui (re)patche les selects une fois les options en main
      this.optionsReady.set(true);
    });
  }

  syncCatalogue(): void {
    this.syncing.set(true);
    this.creditsService.synchroniser().subscribe({
      next:  () => { this._loadCatalogue(); this.syncing.set(false); },
      error: () => this.syncing.set(false),
    });
  }

  private _loadCatalogue(): void {
    this.creditsService.getCatalogue().subscribe({
      next: (list) => this.catalogueOptions.set(list),
    });
  }

  private _patchForm(cfg: CreditConfig): void {
    this.form.patchValue({
      libelle:       cfg.libelle,
      codePays:      cfg.codePays ? cfg.codePays.toUpperCase() : null,
      typeCreditId:  cfg.typeCreditId,
      description:   cfg.description,
      methodeCalcul: cfg.methodeCalcul,
      montantMin:    cfg.montantMin,
      montantMax:    cfg.montantMax,
      tauxMin:       cfg.tauxMin,
      tauxMax:       cfg.tauxMax,
      tauxStandard:  cfg.tauxStandard,
      dureeMin:      cfg.dureeMin,
      dureeMax:      cfg.dureeMax,
    });
  }

  getFlag(code: string | null): string { return code ? getFlagEmoji(code) : ''; }

  setLoading(v: boolean): void { this.saving.set(v); this.activating.set(v); }

  setError(msg: string): void {
    this.errorMessage.set(msg);
    this.saving.set(false);
    this.activating.set(false);
  }

  submit(activate: boolean): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Veuillez corriger les champs en erreur avant de continuer.');
      return;
    }
    if (activate) this.activating.set(true); else this.saving.set(true);
    this.errorMessage.set(null);

    const cfg = this.creditConfig();
    if (cfg) {
      this.saved.emit({ mode: 'edit', payload: this._buildEditPayload(), activate });
    } else {
      this.saved.emit({ mode: 'create', payload: this._buildCreatePayload(), activate });
    }
  }

  close(): void { this.closed.emit(); }

  private _buildCreatePayload(): CreditConfigCreatePayload {
    const v = this.form.getRawValue();
    return {
      creditId:      v.creditId!,
      libelle:       v.libelle,
      codePays:      v.codePays,
      typeCreditId:  v.typeCreditId,
      description:   v.description,
      methodeCalcul: v.methodeCalcul,
      montantMin:    v.montantMin,
      montantMax:    v.montantMax,
      tauxMin:       v.tauxMin,
      tauxMax:       v.tauxMax,
      tauxStandard:  v.tauxStandard,
      dureeMin:      v.dureeMin,
      dureeMax:      v.dureeMax,
    };
  }

  private _buildEditPayload(): CreditConfigParametragePayload {
    const v = this.form.getRawValue();
    return {
      libelle:       v.libelle,
      codePays:      v.codePays,
      typeCreditId:  v.typeCreditId,
      description:   v.description,
      methodeCalcul: v.methodeCalcul,
      montantMin:    v.montantMin,
      montantMax:    v.montantMax,
      tauxMin:       v.tauxMin,
      tauxMax:       v.tauxMax,
      tauxStandard:  v.tauxStandard,
      dureeMin:      v.dureeMin,
      dureeMax:      v.dureeMax,
    };
  }
}
