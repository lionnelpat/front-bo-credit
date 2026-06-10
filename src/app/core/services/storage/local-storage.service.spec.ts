import { TestBed } from '@angular/core/testing';
import { LocalStorageService } from './local-storage.service';
import { StorageKey } from './storage-key.enum';

// ── Helpers ───────────────────────────────────────────────────────────────────
const KEY   = StorageKey.ACCESS_TOKEN;
const KEY2  = StorageKey.REFRESH_TOKEN;
const KEY3  = StorageKey.USER_INFO;
const KEY4  = StorageKey.TOKEN_EXPIRY;

describe('LocalStorageService', () => {
  let service: LocalStorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LocalStorageService);
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // ── set / get ──────────────────────────────────────────────────────────────

  describe('set()', () => {
    it('devrait stocker une chaîne JSON-sérialisée', () => {
      service.set(KEY, 'my-token');
      expect(localStorage.getItem(KEY)).toBe('"my-token"');
    });

    it('devrait stocker un objet sérialisé', () => {
      service.set(KEY3, { username: 'testuser', roles: ['ROLE_USER'] });
      const raw = localStorage.getItem(KEY3);
      expect(raw).not.toBeNull();
      expect(JSON.parse(raw!)).toEqual({ username: 'testuser', roles: ['ROLE_USER'] });
    });

    it('devrait stocker un nombre', () => {
      service.set(KEY4, 1234567890);
      expect(JSON.parse(localStorage.getItem(KEY4)!)).toBe(1234567890);
    });

    it('ne devrait pas lever d\'erreur si localStorage est indisponible', () => {
      const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });
      expect(() => service.set(KEY, 'value')).not.toThrow();
      spy.mockRestore();
    });
  });

  describe('get()', () => {
    it('devrait retourner la valeur désérialisée', () => {
      localStorage.setItem(KEY3, JSON.stringify({ username: 'alice' }));
      expect(service.get<{ username: string }>(KEY3)).toEqual({ username: 'alice' });
    });

    it('devrait retourner null si la clé est absente', () => {
      expect(service.get(KEY)).toBeNull();
    });

    it('devrait retourner null et supprimer la clé corrompue', () => {
      localStorage.setItem(KEY3, '{invalide json}');
      const result = service.get(KEY3);
      expect(result).toBeNull();
      expect(localStorage.getItem(KEY3)).toBeNull();
    });

    it('devrait retourner un tableau', () => {
      service.set(KEY3, ['ROLE_ADMIN', 'ROLE_USER']);
      expect(service.get<string[]>(KEY3)).toEqual(['ROLE_ADMIN', 'ROLE_USER']);
    });
  });

  describe('getString()', () => {
    it('devrait retourner le token brut (sans désérialisation JSON)', () => {
      localStorage.setItem(KEY, 'eyJhbGciOi...');
      expect(service.getString(KEY)).toBe('eyJhbGciOi...');
    });

    it('devrait retourner null si la clé est absente', () => {
      expect(service.getString(KEY2)).toBeNull();
    });

    it('ne devrait pas lever d\'erreur si localStorage est indisponible', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
        throw new Error('SecurityError');
      });
      expect(service.getString(KEY)).toBeNull();
    });
  });

  // ── remove ─────────────────────────────────────────────────────────────────

  describe('remove()', () => {
    it('devrait supprimer une clé existante', () => {
      localStorage.setItem(KEY, '"token"');
      service.remove(KEY);
      expect(localStorage.getItem(KEY)).toBeNull();
    });

    it('ne devrait pas lever d\'erreur sur une clé inexistante', () => {
      expect(() => service.remove(KEY)).not.toThrow();
    });
  });

  // ── has ────────────────────────────────────────────────────────────────────

  describe('has()', () => {
    it('devrait retourner true si la clé existe', () => {
      localStorage.setItem(KEY, '"token"');
      expect(service.has(KEY)).toBe(true);
    });

    it('devrait retourner false si la clé est absente', () => {
      expect(service.has(KEY)).toBe(false);
    });
  });

  // ── clearSession ───────────────────────────────────────────────────────────

  describe('clearSession()', () => {
    it('devrait supprimer toutes les clés BOC_*', () => {
      service.set(KEY,  'token');
      service.set(KEY2, 'refresh');
      service.set(KEY3, { username: 'alice' });
      service.set(KEY4, 9999);

      service.clearSession();

      expect(localStorage.getItem(KEY)).toBeNull();
      expect(localStorage.getItem(KEY2)).toBeNull();
      expect(localStorage.getItem(KEY3)).toBeNull();
      expect(localStorage.getItem(KEY4)).toBeNull();
    });

    it('ne devrait pas supprimer les clés d\'autres applications', () => {
      localStorage.setItem('OTHER_APP_KEY', 'external-value');
      service.set(KEY, 'token');

      service.clearSession();

      expect(localStorage.getItem('OTHER_APP_KEY')).toBe('external-value');
    });

    it('devrait fonctionner sur un storage vide', () => {
      expect(() => service.clearSession()).not.toThrow();
    });
  });

  // ── round-trip ─────────────────────────────────────────────────────────────

  describe('round-trip set/get', () => {
    it('devrait conserver les données après un set/get', () => {
      const user = { username: 'bob', roles: ['ROLE_ADMIN'], email: 'bob@cbao.sn' };
      service.set(KEY3, user);
      expect(service.get(KEY3)).toEqual(user);
    });

    it('devrait conserver un timestamp numérique', () => {
      const ts = Date.now();
      service.set(KEY4, ts);
      expect(service.get<number>(KEY4)).toBe(ts);
    });
  });
});
