import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of } from 'rxjs';
import {
  TypeCreditFormDialogComponent,
} from './type-credit-form-dialog.component';
import { PaysService, Pays } from '@/app/core/services/pays/pays.service';
import { TypeCredit } from '../../models/type-credit.model';

// ── Fixtures ──────────────────────────────────────────────────────────────────
const MOCK_PAYS: Pays[] = [
  { id: '1', codePays: 'SN', libelle: 'Sénégal', devise: 'XOF', tauxTva: 18, tauxUsureMax: 15, actif: true },
  { id: '2', codePays: 'BF', libelle: 'Burkina Fasso', devise: 'XOF', tauxTva: 0.18, tauxUsureMax: 2, actif: true },
];

const MOCK_TYPE_CREDIT: TypeCredit = {
  id: 'abc-123',
  code: 'CRED_IMMO_SN',
  codePays: 'SN',
  libellePays: 'Sénégal',
  libelle: 'Crédit Immobilier',
  description: 'Description test',
  actif: true,
  montantMin: 250_000,
  montantMax: 750_000_000,
  dureeMinMois: 1,
  dureeMaxMois: 240,
  tauxNominalMin: 3.5,
  tauxNominalMax: 15,
  createdAt: '2026-01-01T00:00:00',
  createdBy: 'system',
  updatedAt: '2026-01-01T00:00:00',
  updatedBy: 'system',
};

function createPaysServiceMock() {
  return { getAll: vi.fn(() => of(MOCK_PAYS)) };
}

describe('TypeCreditFormDialogComponent', () => {
  let fixture: ComponentFixture<TypeCreditFormDialogComponent>;
  let component: TypeCreditFormDialogComponent;
  let paysService: ReturnType<typeof createPaysServiceMock>;

  async function createComponent(typeCredit: TypeCredit | null = null) {
    await TestBed.configureTestingModule({
      imports: [TypeCreditFormDialogComponent],
      providers: [
        { provide: PaysService, useValue: paysService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TypeCreditFormDialogComponent);
    component = fixture.componentInstance;

    // Définir les inputs
    fixture.componentRef.setInput('typeCredit', typeCredit);
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
  }

  beforeEach(() => {
    paysService = createPaysServiceMock();
    TestBed.resetTestingModule();
  });

  // ── Mode création ──────────────────────────────────────────────────────────

  describe('Mode création (typeCredit = null)', () => {
    beforeEach(async () => createComponent(null));

    it('devrait créer le composant', () => {
      expect(component).toBeTruthy();
    });

    it('devrait être en mode "create"', () => {
      expect(component.mode()).toBe('create');
    });

    it('devrait avoir le formulaire vide', () => {
      const v = component.form.getRawValue();
      expect(v.libelle).toBe('');
      expect(v.code).toBe('');
      expect(v.codePays).toBe('');
    });

    it('devrait charger les pays au ngOnInit', () => {
      expect(paysService.getAll).toHaveBeenCalled();
      expect(component.paysOptions()).toHaveLength(2);
    });

    it('devrait afficher le bon titre', () => {
      expect(component.title).toBe('Nouveau type de crédit');
    });

    it('devrait afficher le bon sous-titre', () => {
      expect(component.subtitle).toBe('Créez et paramétrez de nouveaux types de crédits');
    });
  });

  // ── Mode édition ───────────────────────────────────────────────────────────

  describe('Mode édition (typeCredit fourni)', () => {
    beforeEach(async () => createComponent(MOCK_TYPE_CREDIT));

    it('devrait être en mode "edit"', () => {
      expect(component.mode()).toBe('edit');
    });

    it('devrait pré-remplir le champ libelle', () => {
      expect(component.form.controls.libelle.value).toBe('Crédit Immobilier');
    });

    it('devrait pré-remplir le champ code', () => {
      expect(component.form.controls.code.value).toBe('CRED_IMMO_SN');
    });

    it('devrait pré-remplir le champ codePays', () => {
      expect(component.form.controls.codePays.value).toBe('SN');
    });

    it('devrait pré-remplir tauxNominalMin', () => {
      expect(component.form.controls.tauxNominalMin.value).toBe(3.5);
    });

    it('devrait pré-remplir tauxNominalMax', () => {
      expect(component.form.controls.tauxNominalMax.value).toBe(15);
    });

    it('devrait pré-remplir montantMin', () => {
      expect(component.form.controls.montantMin.value).toBe(250_000);
    });

    it('devrait pré-remplir montantMax', () => {
      expect(component.form.controls.montantMax.value).toBe(750_000_000);
    });

    it('devrait pré-remplir dureeMinMois', () => {
      expect(component.form.controls.dureeMinMois.value).toBe(1);
    });

    it('devrait pré-remplir dureeMaxMois', () => {
      expect(component.form.controls.dureeMaxMois.value).toBe(240);
    });

    it('devrait afficher le bon titre', () => {
      expect(component.title).toBe('Modifier le type de crédit');
    });
  });

  // ── Validation ─────────────────────────────────────────────────────────────

  describe('Validation du formulaire', () => {
    beforeEach(async () => createComponent(null));

    it('devrait être invalide si libelle est vide', () => {
      component.form.patchValue({ libelle: '' });
      expect(component.form.controls.libelle.invalid).toBe(true);
    });

    it('devrait être invalide si code est vide', () => {
      component.form.patchValue({ code: '' });
      expect(component.form.controls.code.invalid).toBe(true);
    });

    it('devrait être invalide si codePays est vide', () => {
      component.form.patchValue({ codePays: '' });
      expect(component.form.controls.codePays.invalid).toBe(true);
    });

    it('devrait être invalide si tauxNominalMin est null', () => {
      component.form.controls.tauxNominalMin.setValue(null);
      expect(component.form.controls.tauxNominalMin.invalid).toBe(true);
    });

    it('devrait marquer tous les champs comme touchés si submit avec formulaire invalide', () => {
      component.submit(true);
      expect(component.form.controls.libelle.touched).toBe(true);
      expect(component.form.controls.code.touched).toBe(true);
    });
  });

  // ── submit() ───────────────────────────────────────────────────────────────

  describe('submit()', () => {
    beforeEach(async () => createComponent(null));

    function fillValidForm() {
      component.form.patchValue({
        libelle: 'Crédit Test',
        code: 'CRED_TEST_SN',
        codePays: 'SN',
        tauxNominalMin: 5,
        tauxNominalMax: 15,
        montantMin: 100_000,
        montantMax: 50_000_000,
        dureeMinMois: 6,
        dureeMaxMois: 84,
      });
    }

    it('devrait émettre saved avec actif=true quand submit(true)', () => {
      fillValidForm();
      const emitted: { payload: unknown; actif: boolean }[] = [];
      const sub = component.saved.subscribe((v) => emitted.push(v));

      component.submit(true);

      expect(emitted).toHaveLength(1);
      expect(emitted[0].actif).toBe(true);
      sub.unsubscribe();
    });

    it('devrait émettre saved avec actif=false quand submit(false)', () => {
      fillValidForm();
      const emitted: { payload: unknown; actif: boolean }[] = [];
      const sub = component.saved.subscribe((v) => emitted.push(v));

      component.submit(false);

      expect(emitted).toHaveLength(1);
      expect(emitted[0].actif).toBe(false);
      sub.unsubscribe();
    });

    it('devrait inclure codePays dans le payload', () => {
      fillValidForm();
      const emitted: any[] = [];
      const sub = component.saved.subscribe((v) => emitted.push(v));

      component.submit(true);

      expect(emitted[0].payload.codePays).toBe('SN');
      sub.unsubscribe();
    });

    it('ne devrait pas émettre si le formulaire est invalide', () => {
      const emitted: unknown[] = [];
      const sub = component.saved.subscribe((v) => emitted.push(v));

      component.submit(true); // form vide → invalide

      expect(emitted).toHaveLength(0);
      sub.unsubscribe();
    });
  });

  // ── onClose() ──────────────────────────────────────────────────────────────

  describe('onClose()', () => {
    beforeEach(async () => createComponent(null));

    it('devrait émettre l\'événement closed', () => {
      let emitted = false;
      const sub = component.closed.subscribe(() => (emitted = true));

      component.onClose();

      expect(emitted).toBe(true);
      sub.unsubscribe();
    });
  });

  // ── setError / setLoading ──────────────────────────────────────────────────

  describe('setError() / setLoading()', () => {
    beforeEach(async () => createComponent(null));

    it('setError() devrait mettre à jour errorMessage et loading=false', () => {
      component.setLoading(true);
      component.setError('Une erreur inattendue');

      expect(component.errorMessage()).toBe('Une erreur inattendue');
      expect(component.loading()).toBe(false);
    });

    it('setLoading(true) devrait mettre loading=true', () => {
      component.setLoading(true);
      expect(component.loading()).toBe(true);
    });

    it('setLoading(false) devrait mettre loading=false', () => {
      component.setLoading(true);
      component.setLoading(false);
      expect(component.loading()).toBe(false);
    });
  });

  // ── getFlag() ──────────────────────────────────────────────────────────────

  describe('getFlag()', () => {
    beforeEach(async () => createComponent(null));

    it('devrait retourner l\'emoji drapeau pour SN', () => {
      expect(component.getFlag('SN')).toBe('🇸🇳');
    });

    it('devrait retourner l\'emoji drapeau pour BF', () => {
      expect(component.getFlag('BF')).toBe('🇧🇫');
    });

    it('devrait retourner le drapeau blanc pour un code invalide', () => {
      expect(component.getFlag('')).toBe('🏳');
    });
  });
});
