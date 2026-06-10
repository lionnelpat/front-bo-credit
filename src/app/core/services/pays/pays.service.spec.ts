import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PaysService, Pays } from './pays.service';
import { environment } from '@/environments/environment';

// ── Fixtures ──────────────────────────────────────────────────────────────────
const MOCK_PAYS: Pays[] = [
  {
    id: '244a30da-a6d6-408f-b776-f7053c07075e',
    codePays: 'BF',
    libelle: 'Burkina Fasso',
    devise: 'XOF',
    tauxTva: 0.18,
    tauxUsureMax: 2.0,
    actif: true,
  },
  {
    id: '03007792-3e74-41ca-a831-dd0ee3bd5c29',
    codePays: 'BJ',
    libelle: 'Bénin',
    devise: 'XOF',
    tauxTva: 18.0,
    tauxUsureMax: 15.0,
    actif: true,
  },
  {
    id: 'd6209e11-1398-4006-afd4-4c5440c94d9e',
    codePays: 'SN',
    libelle: 'Sénégal',
    devise: 'XOF',
    tauxTva: 18.0,
    tauxUsureMax: 15.0,
    actif: false,
  },
];

const MOCK_API_RESPONSE = {
  success: true,
  data: {
    content: MOCK_PAYS,
    totalElements: 3,
    totalPages: 1,
    number: 0,
    size: 20,
    first: true,
    last: true,
    empty: false,
    numberOfElements: 3,
  },
};

const BASE_URL = `${environment.apiBaseUrl}/pays`;

describe('PaysService', () => {
  let service: PaysService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PaysService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // ── getAll ─────────────────────────────────────────────────────────────────

  describe('getAll()', () => {
    it('devrait effectuer un GET vers /pays', () => {
      service.getAll().subscribe();
      const req = http.expectOne(BASE_URL);
      expect(req.request.method).toBe('GET');
      req.flush(MOCK_API_RESPONSE);
    });

    it('devrait retourner le tableau de pays (data.content)', () => {
      let result: Pays[] | undefined;
      service.getAll().subscribe((pays) => (result = pays));

      http.expectOne(BASE_URL).flush(MOCK_API_RESPONSE);

      expect(result).toHaveLength(3);
      expect(result![0].codePays).toBe('BF');
      expect(result![1].codePays).toBe('BJ');
      expect(result![2].codePays).toBe('SN');
    });

    it('devrait retourner les bonnes propriétés', () => {
      let result: Pays[] | undefined;
      service.getAll().subscribe((pays) => (result = pays));

      http.expectOne(BASE_URL).flush(MOCK_API_RESPONSE);

      const sn = result!.find((p) => p.codePays === 'SN')!;
      expect(sn.libelle).toBe('Sénégal');
      expect(sn.devise).toBe('XOF');
      expect(sn.actif).toBe(false);
    });

    it('devrait propager l\'erreur HTTP', () => {
      let error: unknown;
      service.getAll().subscribe({ error: (e) => (error = e) });

      http.expectOne(BASE_URL).flush('Not Found', { status: 404, statusText: 'Not Found' });

      expect(error).toBeDefined();
    });

    it('devrait retourner un tableau vide si content est vide', () => {
      let result: Pays[] | undefined;
      service.getAll().subscribe((pays) => (result = pays));

      http.expectOne(BASE_URL).flush({
        success: true,
        data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20, first: true, last: true, empty: true, numberOfElements: 0 },
      });

      expect(result).toEqual([]);
    });
  });
});
