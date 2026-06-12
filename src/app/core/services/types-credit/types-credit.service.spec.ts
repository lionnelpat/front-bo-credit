import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TypesCreditService } from './types-credit.service';
import { TypeCredit, TypeCreditPayload } from '../../../features/types-credit/models/type-credit.model';
import { environment } from '@/environments/environment';

// ── Fixtures ──────────────────────────────────────────────────────────────────
const BASE_URL = `${environment.apiBaseUrl}/types-credit`;

const MOCK_TYPE: TypeCredit = {
  id: '641a3c08-c542-4dcf-87ed-3ac7d08ceee3',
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
  createdAt: '2026-06-09T16:33:31',
  createdBy: 'system',
  updatedAt: '2026-06-09T16:33:31',
  updatedBy: 'system',
};

const MOCK_PAYLOAD: TypeCreditPayload = {
  code: 'CRED_CONSO_BF',
  codePays: 'BF',
  libelle: 'Credit consommation',
  actif: true,
  montantMin: 100_000,
  montantMax: 100_000_000,
  dureeMinMois: 6,
  dureeMaxMois: 72,
  tauxNominalMin: 5,
  tauxNominalMax: 10,
};

const PAGE_RESPONSE = {
  success: true,
  data: {
    content: [MOCK_TYPE],
    totalElements: 1,
    totalPages: 1,
    number: 0,
    size: 20,
    first: true,
    last: true,
    empty: false,
    numberOfElements: 1,
  },
};

const ITEM_RESPONSE = { success: true, data: MOCK_TYPE };

describe('TypesCreditService', () => {
  let service: TypesCreditService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TypesCreditService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // ── getAll ─────────────────────────────────────────────────────────────────

  describe('getAll()', () => {
    it('devrait effectuer un GET vers /types-credit sans paramètres', () => {
      service.getAll().subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toHaveLength(0);
      req.flush(PAGE_RESPONSE);
    });

    it('devrait retourner la page paginée', () => {
      let result: unknown;
      service.getAll().subscribe((r) => (result = r));
      http.expectOne((r) => r.url === BASE_URL).flush(PAGE_RESPONSE);
      expect((result as any).content).toHaveLength(1);
      expect((result as any).content[0].id).toBe(MOCK_TYPE.id);
    });
  });

  // ── search ─────────────────────────────────────────────────────────────────

  describe('search()', () => {
    it('devrait appeler GET /types-credit sans params si objet vide', () => {
      service.search({}).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toHaveLength(0);
      req.flush(PAGE_RESPONSE);
    });

    it('devrait envoyer libelle en query param', () => {
      service.search({ libelle: 'consommation' }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.get('libelle')).toBe('consommation');
      req.flush(PAGE_RESPONSE);
    });

    it('devrait envoyer codePays en query param', () => {
      service.search({ codePays: 'SN' }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.get('codePays')).toBe('SN');
      req.flush(PAGE_RESPONSE);
    });

    it('devrait envoyer actif=true en query param', () => {
      service.search({ actif: true }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.get('actif')).toBe('true');
      req.flush(PAGE_RESPONSE);
    });

    it('devrait envoyer actif=false en query param', () => {
      service.search({ actif: false }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.get('actif')).toBe('false');
      req.flush(PAGE_RESPONSE);
    });

    it('ne devrait PAS envoyer actif si null', () => {
      service.search({ actif: null }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.has('actif')).toBe(false);
      req.flush(PAGE_RESPONSE);
    });

    it('ne devrait PAS envoyer libelle si chaîne vide', () => {
      service.search({ libelle: '' }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.has('libelle')).toBe(false);
      req.flush(PAGE_RESPONSE);
    });

    it('devrait envoyer plusieurs paramètres simultanément', () => {
      service.search({ codePays: 'BF', libelle: 'credit', actif: true }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.get('codePays')).toBe('BF');
      expect(req.request.params.get('libelle')).toBe('credit');
      expect(req.request.params.get('actif')).toBe('true');
      req.flush(PAGE_RESPONSE);
    });

    it('devrait envoyer codeTypeCredit en query param', () => {
      service.search({ codeTypeCredit: 'CRED_CONSO_BF' }).subscribe();
      const req = http.expectOne((r) => r.url === BASE_URL);
      expect(req.request.params.get('codeTypeCredit')).toBe('CRED_CONSO_BF');
      req.flush(PAGE_RESPONSE);
    });

    it('devrait retourner la liste filtrée', () => {
      let result: unknown;
      service.search({ codePays: 'BF' }).subscribe((r) => (result = r));
      http.expectOne((r) => r.url === BASE_URL).flush(PAGE_RESPONSE);
      expect((result as any).content[0].codePays).toBe('BF');
    });

    it('devrait propager l\'erreur HTTP', () => {
      let error: unknown;
      service.search({ libelle: 'test' }).subscribe({ error: (e) => (error = e) });
      http.expectOne((r) => r.url === BASE_URL).flush('Not Found', { status: 404, statusText: 'Not Found' });
      expect(error).toBeDefined();
    });
  });

  // ── create ─────────────────────────────────────────────────────────────────

  describe('create()', () => {
    it('devrait effectuer un POST vers /types-credit', () => {
      service.create(MOCK_PAYLOAD).subscribe();
      const req = http.expectOne(BASE_URL);
      expect(req.request.method).toBe('POST');
      req.flush(ITEM_RESPONSE);
    });

    it('devrait envoyer le payload correct', () => {
      service.create(MOCK_PAYLOAD).subscribe();
      const req = http.expectOne(BASE_URL);
      expect(req.request.body).toEqual(MOCK_PAYLOAD);
      req.flush(ITEM_RESPONSE);
    });

    it('devrait retourner le TypeCredit créé', () => {
      let result: TypeCredit | undefined;
      service.create(MOCK_PAYLOAD).subscribe((r) => (result = r));
      http.expectOne(BASE_URL).flush(ITEM_RESPONSE);
      expect(result!.id).toBe(MOCK_TYPE.id);
    });

    it('devrait propager l\'erreur en cas de code dupliqué', () => {
      let error: unknown;
      service.create(MOCK_PAYLOAD).subscribe({ error: (e) => (error = e) });
      http.expectOne(BASE_URL).flush(
        { success: false, message: "Un type de crédit avec le code 'CRED_CONSO_BF' existe déjà" },
        { status: 409, statusText: 'Conflict' }
      );
      expect(error).toBeDefined();
    });
  });

  // ── update ─────────────────────────────────────────────────────────────────

  describe('update()', () => {
    it('devrait effectuer un PUT vers /types-credit/:id', () => {
      service.update(MOCK_TYPE.id, MOCK_PAYLOAD).subscribe();
      const req = http.expectOne(`${BASE_URL}/${MOCK_TYPE.id}`);
      expect(req.request.method).toBe('PUT');
      req.flush(ITEM_RESPONSE);
    });

    it('devrait envoyer le payload mis à jour', () => {
      const updated = { ...MOCK_PAYLOAD, libelle: 'Nouveau libelle' };
      service.update(MOCK_TYPE.id, updated).subscribe();
      const req = http.expectOne(`${BASE_URL}/${MOCK_TYPE.id}`);
      expect(req.request.body.libelle).toBe('Nouveau libelle');
      req.flush(ITEM_RESPONSE);
    });
  });

  // ── delete ─────────────────────────────────────────────────────────────────

  describe('delete()', () => {
    it('devrait effectuer un DELETE vers /types-credit/:id', () => {
      service.delete(MOCK_TYPE.id).subscribe();
      const req = http.expectOne(`${BASE_URL}/${MOCK_TYPE.id}`);
      expect(req.request.method).toBe('DELETE');
      req.flush({ success: true, data: null });
    });
  });

  // ── toggleActif ────────────────────────────────────────────────────────────

  describe('toggleActif()', () => {
    it('devrait effectuer un PATCH vers /types-credit/:id/statut', () => {
      service.toggleActif(MOCK_TYPE.id, false).subscribe();
      const req = http.expectOne((r) => r.url === `${BASE_URL}/${MOCK_TYPE.id}/statut`);
      expect(req.request.method).toBe('PATCH');
      req.flush(ITEM_RESPONSE);
    });

    it('devrait envoyer actif=true en query param', () => {
      service.toggleActif(MOCK_TYPE.id, true).subscribe();
      const req = http.expectOne((r) => r.url === `${BASE_URL}/${MOCK_TYPE.id}/statut`);
      expect(req.request.params.get('actif')).toBe('true');
      req.flush(ITEM_RESPONSE);
    });

    it('devrait envoyer actif=false en query param', () => {
      service.toggleActif(MOCK_TYPE.id, false).subscribe();
      const req = http.expectOne((r) => r.url === `${BASE_URL}/${MOCK_TYPE.id}/statut`);
      expect(req.request.params.get('actif')).toBe('false');
      req.flush(ITEM_RESPONSE);
    });

    it('devrait envoyer un body null', () => {
      service.toggleActif(MOCK_TYPE.id, true).subscribe();
      const req = http.expectOne((r) => r.url === `${BASE_URL}/${MOCK_TYPE.id}/statut`);
      expect(req.request.body).toBeNull();
      req.flush(ITEM_RESPONSE);
    });
  });
});
