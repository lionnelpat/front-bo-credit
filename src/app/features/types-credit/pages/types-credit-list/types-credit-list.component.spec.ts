import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of, throwError } from 'rxjs';
import { TypesCreditListComponent } from './types-credit-list.component';
import { TypesCreditService } from '../../../../core/services/types-credit/types-credit.service';
import { TypeCredit, TypeCreditPayload } from '../../models/type-credit.model';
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

function createServiceMock() {
  return {
    getAll:      vi.fn(() => of(MOCK_PAGE_RESPONSE)),
    create:      vi.fn(() => of(MOCK_ITEM_1)),
    update:      vi.fn(() => of(MOCK_ITEM_1)),
    delete:      vi.fn(() => of(undefined)),
    toggleActif: vi.fn(() => of(MOCK_ITEM_1)),
  };
}

describe('TypesCreditListComponent', () => {
  let fixture: ComponentFixture<TypesCreditListComponent>;
  let component: TypesCreditListComponent;
  let service: ReturnType<typeof createServiceMock>;
  let messageService: MessageService;
  let confirmationService: ConfirmationService;

  beforeEach(async () => {
    service = createServiceMock();

    await TestBed.configureTestingModule({
      imports: [TypesCreditListComponent],
      providers: [
        { provide: TypesCreditService, useValue: service },
        MessageService,
        ConfirmationService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TypesCreditListComponent);
    component = fixture.componentInstance;
    messageService = TestBed.inject(MessageService);
    confirmationService = TestBed.inject(ConfirmationService);
    fixture.detectChanges();
  });

  // ── Init ───────────────────────────────────────────────────────────────────

  it('devrait créer le composant', () => {
    expect(component).toBeTruthy();
  });

  it('devrait appeler getAll() au ngOnInit', () => {
    expect(service.getAll).toHaveBeenCalledOnce();
  });

  it('devrait charger les items au démarrage', () => {
    expect(component.items()).toHaveLength(2);
  });

  it('devrait mettre loading=false après le chargement', () => {
    expect(component.loading()).toBe(false);
  });

  it('devrait mettre loading=false en cas d\'erreur de chargement', () => {
    service.getAll.mockReturnValue(throwError(() => new Error('500')));
    component.loadAll();
    expect(component.loading()).toBe(false);
  });

  // ── Dialog ─────────────────────────────────────────────────────────────────

  describe('Gestion du dialog', () => {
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

  // ── onSaved — création ────────────────────────────────────────────────────

  describe('onSaved() — création', () => {
    const PAYLOAD: TypeCreditPayload = {
      code: 'NEW_CODE', codePays: 'SN', libelle: 'Nouveau',
      actif: true, montantMin: 1, montantMax: 100, dureeMinMois: 1,
      dureeMaxMois: 12, tauxNominalMin: 1, tauxNominalMax: 10,
    };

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
  });

  // ── deleteItem ────────────────────────────────────────────────────────────

  describe('deleteItem()', () => {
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
    it('devrait retourner le drapeau pour SN', () => {
      expect(component.getFlag('SN')).toBe('🇸🇳');
    });

    it('devrait retourner le drapeau pour BF', () => {
      expect(component.getFlag('BF')).toBe('🇧🇫');
    });
  });
});
