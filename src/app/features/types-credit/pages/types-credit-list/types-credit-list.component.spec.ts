import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of, throwError } from 'rxjs';
import { TypesCreditListComponent } from './types-credit-list.component';
import { TypesCreditService } from '../../../../core/services/types-credit/types-credit.service';
import { PaysService, Pays } from '@/app/core/services/pays/pays.service';
import { TypeCredit, TypeCreditPayload, TypeCreditSearchParams } from '../../models/type-credit.model';
import { MessageService, ConfirmationService } from 'primeng/api';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const MOCK_ITEM_1: TypeCredit = {
  id: 'id-001',
  code: 'CRED_CONSO_BF',
  codePays: 'BF',
  libellePays: 'Burkina Fasso',
  libelle: 'Credit consommation',
  description: null,
  actif: true,
  montantMin: 100_000,
  montantMax: 100_000_000,
  dureeMinMois: 6,
  dureeMaxMois: 72,
  tauxNominalMin: 5,
  tauxNominalMax: 10,
  createdAt: '2026-01-01T00:00:00',
  createdBy: 'system',
  updatedAt: '2026-01-01T00:00:00',
  updatedBy: 'system',
};

const MOCK_ITEM_2: TypeCredit = {
  ...MOCK_ITEM_1,
  id: 'id-002',
  code: 'CRED_CONSO_SN',
  codePays: 'SN',
  libellePays: 'Sénégal',
  libelle: 'Crédit Consommation Sénégal',
  actif: false,
};

const MOCK_PAGE_RESPONSE = {
  content: [MOCK_ITEM_1, MOCK_ITEM_2],
  totalElements: 2,
  totalPages: 1,
  number: 0,
  size: 20,
  first: true,
  last: true,
  empty: false,
  numberOfElements: 2,
};

const MOCK_PAYS: Pays[] = [
  { id: '1', codePays: 'BF', libelle: 'Burkina Faso', devise: 'XOF', tauxTva: 18, tauxUsureMax: 24, actif: true },
  { id: '2', codePays: 'SN', libelle: 'Sénégal',      devise: 'XOF', tauxTva: 18, tauxUsureMax: 24, actif: true },
];

// ── Mock factories ────────────────────────────────────────────────────────────

function createServiceMock() {
  return {
    getAll:      vi.fn(() => of(MOCK_PAGE_RESPONSE)),
    search:      vi.fn((_params: TypeCreditSearchParams) => of(MOCK_PAGE_RESPONSE)),
    create:      vi.fn(() => of(MOCK_ITEM_1)),
    update:      vi.fn(() => of(MOCK_ITEM_1)),
    delete:      vi.fn(() => of(undefined)),
    toggleActif: vi.fn(() => of(MOCK_ITEM_1)),
  };
}

function createPaysServiceMock() {
  return { getAll: vi.fn(() => of(MOCK_PAYS)) };
}

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('TypesCreditListComponent', () => {
  let fixture: ComponentFixture<TypesCreditListComponent>;
  let component: TypesCreditListComponent;
  let service: ReturnType<typeof createServiceMock>;

  /** Configure TestBed et crée le composant. Utilise de faux timers Vitest. */
  async function setup(): Promise<void> {
    service = createServiceMock();
    const paysService = createPaysServiceMock();

    await TestBed.configureTestingModule({
      imports: [TypesCreditListComponent],
      providers: [
        { provide: TypesCreditService, useValue: service },
        { provide: PaysService, useValue: paysService },
        MessageService,
        ConfirmationService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TypesCreditListComponent);
    component = fixture.componentInstance;
  }

  /** Lance ngOnInit + laisse le debounce initial se déclencher. */
  function init(): void {
    fixture.detectChanges();           // ngOnInit → subscribe + updateValueAndValidity
    vi.advanceTimersByTime(400);       // debounce 350 ms → search() se déclenche
  }

  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  // ── Initialisation ─────────────────────────────────────────────────────────

  describe('Initialisation', () => {
    it('devrait créer le composant', async () => {
      await setup(); init();
      expect(component).toBeTruthy();
    });

    it('devrait charger les pays au démarrage', async () => {
      await setup(); init();
      expect(component.paysOptions()).toHaveLength(2);
    });

    it('devrait appeler search() au démarrage via updateValueAndValidity', async () => {
      await setup(); init();
      expect(service.search).toHaveBeenCalled();
    });

    it('devrait charger les items au démarrage', async () => {
      await setup(); init();
      expect(component.items()).toHaveLength(2);
    });

    it('devrait mettre loading=false après le chargement', async () => {
      await setup(); init();
      expect(component.loading()).toBe(false);
    });

    it('devrait mettre loading=false en cas d\'erreur', async () => {
      await setup();
      service.search.mockReturnValue(throwError(() => new Error('500')));
      init();
      expect(component.loading()).toBe(false);
    });
  });

  // ── Recherche — libellé ────────────────────────────────────────────────────

  describe('Recherche — libellé', () => {
    beforeEach(async () => { await setup(); init(); service.search.mockClear(); });

    it('devrait appeler search avec libelle après le debounce', () => {
      component.searchForm.patchValue({ libelle: 'habitat' });
      vi.advanceTimersByTime(400);
      expect(service.search).toHaveBeenCalledWith(
        expect.objectContaining({ libelle: 'habitat' })
      );
    });

    it('ne devrait pas envoyer libelle si la valeur est vide', () => {
      component.searchForm.patchValue({ libelle: '' });
      vi.advanceTimersByTime(400);
      const lastCall = service.search.mock.calls.at(-1)?.[0] as TypeCreditSearchParams | undefined;
      expect(lastCall?.libelle).toBeUndefined();
    });

    it('ne devrait déclencher qu\'une seule requête après plusieurs frappes rapides', () => {
      component.searchForm.patchValue({ libelle: 'c' });
      vi.advanceTimersByTime(100);
      component.searchForm.patchValue({ libelle: 'cr' });
      vi.advanceTimersByTime(100);
      component.searchForm.patchValue({ libelle: 'cre' });
      vi.advanceTimersByTime(400);
      expect(service.search).toHaveBeenCalledTimes(1);
      const lastCall = service.search.mock.calls.at(-1)?.[0] as TypeCreditSearchParams;
      expect(lastCall.libelle).toBe('cre');
    });
  });

  // ── Recherche — codePays ───────────────────────────────────────────────────

  describe('Recherche — codePays', () => {
    beforeEach(async () => { await setup(); init(); service.search.mockClear(); });

    it('devrait appeler search avec codePays', () => {
      component.searchForm.patchValue({ codePays: 'SN' });
      vi.advanceTimersByTime(400);
      expect(service.search).toHaveBeenCalledWith(
        expect.objectContaining({ codePays: 'SN' })
      );
    });

    it('ne devrait pas envoyer codePays si vide', () => {
      component.searchForm.patchValue({ codePays: '' });
      vi.advanceTimersByTime(400);
      const lastCall = service.search.mock.calls.at(-1)?.[0] as TypeCreditSearchParams | undefined;
      expect(lastCall?.codePays).toBeUndefined();
    });
  });

  // ── Recherche — statut ─────────────────────────────────────────────────────

  describe('Recherche — statut actif', () => {
    beforeEach(async () => { await setup(); init(); service.search.mockClear(); });

    it('devrait appeler search avec actif=true', () => {
      component.searchForm.patchValue({ actif: true });
      vi.advanceTimersByTime(400);
      expect(service.search).toHaveBeenCalledWith(
        expect.objectContaining({ actif: true })
      );
    });

    it('devrait appeler search avec actif=false', () => {
      component.searchForm.patchValue({ actif: false });
      vi.advanceTimersByTime(400);
      expect(service.search).toHaveBeenCalledWith(
        expect.objectContaining({ actif: false })
      );
    });

    it('ne devrait pas envoyer actif si null', () => {
      component.searchForm.patchValue({ actif: null });
      vi.advanceTimersByTime(400);
      const lastCall = service.search.mock.calls.at(-1)?.[0] as TypeCreditSearchParams | undefined;
      expect(lastCall?.actif).toBeUndefined();
    });
  });

  // ── hasActiveFilters ───────────────────────────────────────────────────────

  describe('hasActiveFilters', () => {
    beforeEach(async () => { await setup(); init(); });

    it('devrait retourner false quand aucun filtre n\'est actif', () => {
      component.searchForm.reset({ libelle: '', codePays: '', actif: null });
      expect(component.hasActiveFilters).toBe(false);
    });

    it('devrait retourner true si libelle est renseigné', () => {
      component.searchForm.patchValue({ libelle: 'test' });
      expect(component.hasActiveFilters).toBe(true);
    });

    it('devrait retourner true si codePays est renseigné', () => {
      component.searchForm.patchValue({ codePays: 'BF' });
      expect(component.hasActiveFilters).toBe(true);
    });

    it('devrait retourner true si actif=true', () => {
      component.searchForm.patchValue({ actif: true });
      expect(component.hasActiveFilters).toBe(true);
    });

    it('devrait retourner true si actif=false', () => {
      component.searchForm.patchValue({ actif: false });
      expect(component.hasActiveFilters).toBe(true);
    });
  });

  // ── resetSearch ────────────────────────────────────────────────────────────

  describe('resetSearch()', () => {
    beforeEach(async () => { await setup(); init(); });

    it('devrait remettre le formulaire à zéro', () => {
      component.searchForm.patchValue({ libelle: 'test', codePays: 'BF', actif: true });
      vi.advanceTimersByTime(400);
      component.resetSearch();
      expect(component.searchForm.getRawValue()).toEqual({ libelle: '', codePays: '', actif: null });
    });

    it('devrait déclencher une nouvelle recherche sans filtres', () => {
      component.searchForm.patchValue({ libelle: 'test' });
      vi.advanceTimersByTime(400);
      service.search.mockClear();

      component.resetSearch();
      vi.advanceTimersByTime(400);

      const lastCall = service.search.mock.calls.at(-1)?.[0] as TypeCreditSearchParams;
      expect(lastCall.libelle).toBeUndefined();
      expect(lastCall.codePays).toBeUndefined();
      expect(lastCall.actif).toBeUndefined();
    });

    it('devrait mettre hasActiveFilters à false', () => {
      component.searchForm.patchValue({ libelle: 'test', codePays: 'BF' });
      component.resetSearch();
      vi.advanceTimersByTime(400);
      expect(component.hasActiveFilters).toBe(false);
    });
  });

  // ── Dialog ─────────────────────────────────────────────────────────────────

  describe('Gestion du dialog', () => {
    beforeEach(async () => { await setup(); init(); });

    it('openCreateDialog() devrait mettre selectedItem=null et dialogVisible=true', () => {
      component.openCreateDialog();
      expect(component.selectedItem()).toBeNull();
      expect(component.dialogVisible()).toBe(true);
    });

    it('openEditDialog() devrait définir selectedItem et dialogVisible=true', () => {
      component.openEditDialog(MOCK_ITEM_1);
      expect(component.selectedItem()).toEqual(MOCK_ITEM_1);
      expect(component.dialogVisible()).toBe(true);
    });

    it('closeDialog() devrait remettre dialogVisible=false et selectedItem=null', () => {
      component.openEditDialog(MOCK_ITEM_1);
      component.closeDialog();
      expect(component.dialogVisible()).toBe(false);
      expect(component.selectedItem()).toBeNull();
    });
  });

  // ── onSaved — création ─────────────────────────────────────────────────────

  describe('onSaved() — création', () => {
    const PAYLOAD: TypeCreditPayload = {
      code: 'NEW_CODE', codePays: 'SN', libelle: 'Nouveau',
      actif: true, montantMin: 1, montantMax: 100, dureeMinMois: 1,
      dureeMaxMois: 12, tauxNominalMin: 1, tauxNominalMax: 10,
    };

    beforeEach(async () => { await setup(); init(); });

    it('devrait appeler service.create si selectedItem est null', () => {
      component.selectedItem.set(null);
      service.create.mockReturnValue(of(MOCK_ITEM_1));
      component.onSaved({ payload: PAYLOAD, actif: true });
      expect(service.create).toHaveBeenCalledWith(PAYLOAD);
    });

    it('devrait ajouter le nouvel item à la liste', () => {
      const initial = component.items().length;
      component.selectedItem.set(null);
      const newItem: TypeCredit = { ...MOCK_ITEM_1, id: 'new-id', code: 'NEW_CODE' };
      service.create.mockReturnValue(of(newItem));
      component.onSaved({ payload: PAYLOAD, actif: true });
      expect(component.items()).toHaveLength(initial + 1);
    });

    it('devrait incrémenter totalItems après création', () => {
      const before = component.totalItems();
      component.selectedItem.set(null);
      service.create.mockReturnValue(of({ ...MOCK_ITEM_1, id: 'new-id' }));
      component.onSaved({ payload: PAYLOAD, actif: true });
      expect(component.totalItems()).toBe(before + 1);
    });

    it('devrait fermer le dialog après succès', () => {
      component.selectedItem.set(null);
      service.create.mockReturnValue(of(MOCK_ITEM_1));
      component.onSaved({ payload: PAYLOAD, actif: true });
      expect(component.dialogVisible()).toBe(false);
    });
  });

  // ── onSaved — édition ─────────────────────────────────────────────────────

  describe('onSaved() — édition', () => {
    const PAYLOAD: TypeCreditPayload = {
      code: 'CRED_CONSO_BF', codePays: 'BF', libelle: 'Modifié',
      actif: true, montantMin: 1, montantMax: 100, dureeMinMois: 1,
      dureeMaxMois: 12, tauxNominalMin: 1, tauxNominalMax: 10,
    };

    beforeEach(async () => { await setup(); init(); });

    it('devrait appeler service.update avec l\'id du selectedItem', () => {
      component.selectedItem.set(MOCK_ITEM_1);
      const updated: TypeCredit = { ...MOCK_ITEM_1, libelle: 'Modifié' };
      service.update.mockReturnValue(of(updated));
      component.onSaved({ payload: PAYLOAD, actif: true });
      expect(service.update).toHaveBeenCalledWith(MOCK_ITEM_1.id, PAYLOAD);
    });

    it('devrait mettre à jour l\'item dans la liste', () => {
      component.selectedItem.set(MOCK_ITEM_1);
      const updated: TypeCredit = { ...MOCK_ITEM_1, libelle: 'Modifié' };
      service.update.mockReturnValue(of(updated));
      component.onSaved({ payload: PAYLOAD, actif: true });
      const found = component.items().find((i) => i.id === MOCK_ITEM_1.id);
      expect(found!.libelle).toBe('Modifié');
    });

    it('devrait fermer le dialog après modification réussie', () => {
      component.selectedItem.set(MOCK_ITEM_1);
      service.update.mockReturnValue(of(MOCK_ITEM_1));
      component.onSaved({ payload: PAYLOAD, actif: true });
      expect(component.dialogVisible()).toBe(false);
    });
  });

  // ── deleteItem ────────────────────────────────────────────────────────────

  describe('deleteItem()', () => {
    beforeEach(async () => { await setup(); init(); });

    it('devrait appeler service.delete avec l\'id', () => {
      service.delete.mockReturnValue(of(undefined));
      component.deleteItem(MOCK_ITEM_1);
      expect(service.delete).toHaveBeenCalledWith(MOCK_ITEM_1.id);
    });

    it('devrait retirer l\'item de la liste après suppression', () => {
      service.delete.mockReturnValue(of(undefined));
      component.deleteItem(MOCK_ITEM_1);
      expect(component.items().find((i) => i.id === MOCK_ITEM_1.id)).toBeUndefined();
    });

    it('devrait laisser les autres items intacts', () => {
      service.delete.mockReturnValue(of(undefined));
      component.deleteItem(MOCK_ITEM_1);
      expect(component.items().find((i) => i.id === MOCK_ITEM_2.id)).toBeDefined();
    });

    it('devrait gérer une erreur de suppression sans planter', () => {
      service.delete.mockReturnValue(throwError(() => ({ error: { message: 'Impossible' } })));
      expect(() => component.deleteItem(MOCK_ITEM_1)).not.toThrow();
    });
  });

  // ── toggleActif ───────────────────────────────────────────────────────────

  describe('toggleActif()', () => {
    beforeEach(async () => { await setup(); init(); });

    it('devrait mettre à jour actif optimistiquement avant la réponse serveur', () => {
      service.toggleActif.mockReturnValue(of({ ...MOCK_ITEM_1, actif: false }));
      component.toggleActif(MOCK_ITEM_1, false);
      const item = component.items().find((i) => i.id === MOCK_ITEM_1.id);
      expect(item!.actif).toBe(false);
    });

    it('devrait appeler service.toggleActif avec id et nouveau statut', () => {
      service.toggleActif.mockReturnValue(of({ ...MOCK_ITEM_1, actif: false }));
      component.toggleActif(MOCK_ITEM_1, false);
      expect(service.toggleActif).toHaveBeenCalledWith(MOCK_ITEM_1.id, false);
    });

    it('devrait rollback l\'état en cas d\'erreur', () => {
      const original = MOCK_ITEM_1.actif; // true
      service.toggleActif.mockReturnValue(throwError(() => ({ error: { message: 'Erreur' } })));
      component.toggleActif(MOCK_ITEM_1, false);
      const item = component.items().find((i) => i.id === MOCK_ITEM_1.id);
      expect(item!.actif).toBe(original);
    });
  });

  // ── formatMontant ─────────────────────────────────────────────────────────

  describe('formatMontant()', () => {
    beforeEach(async () => { await setup(); init(); });

    it('devrait formater en K pour les milliers', () => {
      expect(component.formatMontant(100_000, 500_000)).toBe('100K - 500K');
    });

    it('devrait formater en M pour les millions', () => {
      expect(component.formatMontant(1_000_000, 50_000_000)).toBe('1M - 50M');
    });

    it('devrait formater en Md pour les milliards', () => {
      expect(component.formatMontant(1_000_000_000, 2_000_000_000)).toBe('1Md - 2Md');
    });

    it('devrait afficher les valeurs brutes en dessous de 1000', () => {
      expect(component.formatMontant(500, 999)).toBe('500 - 999');
    });
  });

  // ── getFlag ───────────────────────────────────────────────────────────────

  describe('getFlag()', () => {
    beforeEach(async () => { await setup(); init(); });

    it('devrait retourner le drapeau pour SN', () => {
      expect(component.getFlag('SN')).toBe('🇸🇳');
    });

    it('devrait retourner le drapeau pour BF', () => {
      expect(component.getFlag('BF')).toBe('🇧🇫');
    });

    it('devrait retourner 🏳 pour un code invalide', () => {
      expect(component.getFlag('')).toBe('🏳');
    });
  });
});
