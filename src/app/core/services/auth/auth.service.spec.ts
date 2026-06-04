import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';
import { LocalStorageService } from '../storage/local-storage.service';
import { StorageKey } from '../storage/storage-key.enum';
import { environment } from '@/environments/environment';
import { UserInfo } from '@/app/core/interfaces/user.interface';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Génère un JWT minimal valide pour les tests (pas de vérification de signature). */
function buildFakeJwt(payload: Record<string, unknown>): string {
  const toBase64Url = (obj: unknown) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

  const header  = toBase64Url({ alg: 'HS256', typ: 'JWT' });
  const body    = toBase64Url(payload);
  return `${header}.${body}.fake-signature`;
}

const FUTURE_EXP = Math.floor(Date.now() / 1000) + 3600; // +1h
const PAST_EXP   = Math.floor(Date.now() / 1000) - 3600; // -1h

const VALID_PAYLOAD = {
  sub:                  'user-123',
  preferred_username:   'testuser',
  email:                'test@cbao.sn',
  given_name:           'Test',
  family_name:          'User',
  codeBanque:           'CBAO',
  codeMembre:           'SN',
  exp:                  FUTURE_EXP,
  realm_access:         { roles: ['ROLE_USER', 'offline_access'] },
};

const ADMIN_PAYLOAD = {
  ...VALID_PAYLOAD,
  sub:              'admin-456',
  preferred_username: 'adminuser',
  email:            'admin@cbao.sn',
  realm_access:     { roles: ['ROLE_ADMIN', 'ROLE_USER', 'offline_access'] },
  roles:            ['ROLE_ADMIN'], // rôles racine (dupliqué intentionnellement)
};

const VALID_TOKEN  = buildFakeJwt(VALID_PAYLOAD);
const ADMIN_TOKEN  = buildFakeJwt(ADMIN_PAYLOAD);
const EXPIRED_TOKEN = buildFakeJwt({ ...VALID_PAYLOAD, exp: PAST_EXP });

const MOCK_TOKEN_RESPONSE = {
  access_token:  VALID_TOKEN,
  refresh_token: 'refresh-token-abc',
  expires_in:    3600,
  token_type:    'Bearer',
};

// ─────────────────────────────────────────────────────────────────────────────
// Mock LocalStorageService — in-memory, espionné
// ─────────────────────────────────────────────────────────────────────────────
function createStorageMock() {
  const store = new Map<string, string>();

  return {
    _store: store,
    set:          vi.fn((key: StorageKey, value: unknown) => store.set(key, JSON.stringify(value))),
    get:          vi.fn(<T>(key: StorageKey): T | null => {
      const raw = store.get(key);
      return raw !== undefined ? (JSON.parse(raw) as T) : null;
    }),
    getString:    vi.fn((key: StorageKey): string | null => store.get(key) ?? null),
    remove:       vi.fn((key: StorageKey) => { store.delete(key); }),
    has:          vi.fn((key: StorageKey) => store.has(key)),
    clearSession: vi.fn(() => store.clear()),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Suite de tests
// ─────────────────────────────────────────────────────────────────────────────
describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;
  let storageMock: ReturnType<typeof createStorageMock>;

  beforeEach(() => {
    storageMock = createStorageMock();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LocalStorageService, useValue: storageMock },
      ],
    });

    service  = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router   = TestBed.inject(Router);

    // Empêcher la navigation réelle dans les tests
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    httpMock.verify();
    vi.clearAllMocks();
  });

  // ── Construction ────────────────────────────────────────────────────────────

  it('devrait être créé', () => {
    expect(service).toBeTruthy();
  });

  it('devrait initialiser currentUser à null si aucun token en storage', () => {
    expect(service.currentUser()).toBeNull();
  });

  it('devrait restaurer l\'utilisateur depuis le storage si le token est valide', () => {
    const savedUser: UserInfo = {
      username: 'testuser', email: 'test@cbao.sn',
      firstName: 'Test', lastName: 'User',
      codeBanque: 'CBAO', codeMembre: 'SN',
      roles: ['ROLE_USER'], isAdmin: false,
    };

    const localStore = createStorageMock();
    localStore._store.set(StorageKey.ACCESS_TOKEN, VALID_TOKEN);
    localStore._store.set(StorageKey.USER_INFO, JSON.stringify(savedUser));
    localStore.getString.mockImplementation(
      (key: StorageKey) => localStore._store.get(key) ?? null
    );
    localStore.get.mockImplementation(<T>(key: StorageKey): T | null => {
      const raw = localStore._store.get(key);
      return raw !== undefined ? JSON.parse(raw) as T : null;
    });

    // Recréer le service avec le nouveau storage pré-rempli
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LocalStorageService, useValue: localStore },
      ],
    });
    const freshService = TestBed.inject(AuthService);
    expect(freshService.currentUser()).toEqual(savedUser);
  });

  // ── authenticate() ──────────────────────────────────────────────────────────

  describe('authenticate()', () => {
    it('devrait faire un POST vers le token endpoint Keycloak', () => {
      service.authenticate('user@cbao.sn', 'pass').subscribe();

      const req = httpMock.expectOne(environment.keycloak.tokenEndpoint);
      expect(req.request.method).toBe('POST');
      req.flush(MOCK_TOKEN_RESPONSE);
    });

    it('devrait envoyer les credentials encodés en form-urlencoded', () => {
      service.authenticate('user@cbao.sn', 'pass').subscribe();

      const req = httpMock.expectOne(environment.keycloak.tokenEndpoint);
      expect(req.request.headers.get('Content-Type')).toContain('application/x-www-form-urlencoded');
      expect(req.request.body).toContain('username=user@cbao.sn');
      expect(req.request.body).toContain(`client_id=${environment.keycloak.clientId}`);
      expect(req.request.body).toContain(`grant_type=${environment.keycloak.grantType}`);
      req.flush(MOCK_TOKEN_RESPONSE);
    });

    it('ne devrait pas inclure le mot de passe en clair dans les headers', () => {
      service.authenticate('user@cbao.sn', 's3cr3t').subscribe();

      const req = httpMock.expectOne(environment.keycloak.tokenEndpoint);
      // Le mot de passe doit être dans le body (form-data), pas dans les headers
      expect(req.request.headers.get('Authorization')).toBeNull();
      req.flush(MOCK_TOKEN_RESPONSE);
    });
  });

  // ── saveSession() ───────────────────────────────────────────────────────────

  describe('saveSession()', () => {
    it('devrait stocker l\'access_token dans le storage', () => {
      service.saveSession(MOCK_TOKEN_RESPONSE);
      expect(storageMock.set).toHaveBeenCalledWith(StorageKey.ACCESS_TOKEN, VALID_TOKEN);
    });

    it('devrait stocker le refresh_token dans le storage', () => {
      service.saveSession(MOCK_TOKEN_RESPONSE);
      expect(storageMock.set).toHaveBeenCalledWith(StorageKey.REFRESH_TOKEN, 'refresh-token-abc');
    });

    it('devrait stocker l\'expiry calculé depuis expires_in', () => {
      const before = Date.now();
      service.saveSession(MOCK_TOKEN_RESPONSE);
      const after = Date.now();

      const expiryArg = storageMock.set.mock.calls
        .find(c => c[0] === StorageKey.TOKEN_EXPIRY)?.[1] as number;

      expect(expiryArg).toBeGreaterThanOrEqual(before + 3600 * 1000);
      expect(expiryArg).toBeLessThanOrEqual(after  + 3600 * 1000);
    });

    it('devrait décoder le JWT et stocker les infos utilisateur', () => {
      service.saveSession(MOCK_TOKEN_RESPONSE);

      const userArg = storageMock.set.mock.calls
        .find(c => c[0] === StorageKey.USER_INFO)?.[1] as UserInfo;

      expect(userArg).toBeDefined();
      expect(userArg.username).toBe('testuser');
      expect(userArg.email).toBe('test@cbao.sn');
      expect(userArg.firstName).toBe('Test');
      expect(userArg.lastName).toBe('User');
    });

    it('devrait mettre à jour le signal currentUser', () => {
      expect(service.currentUser()).toBeNull();
      service.saveSession(MOCK_TOKEN_RESPONSE);
      expect(service.currentUser()).not.toBeNull();
      expect(service.currentUser()?.username).toBe('testuser');
    });

    it('devrait ne pas planter si le JWT est malformé', () => {
      expect(() => service.saveSession({ ...MOCK_TOKEN_RESPONSE, access_token: 'not-a-jwt' }))
        .not.toThrow();
      expect(service.currentUser()).toBeNull();
    });
  });

  // ── isTokenValid() ──────────────────────────────────────────────────────────

  describe('isTokenValid()', () => {
    it('devrait retourner false si aucun token en storage', () => {
      storageMock.getString.mockReturnValue(null);
      expect(service.isTokenValid()).toBe(false);
    });

    it('devrait retourner true pour un token non expiré', () => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
      expect(service.isTokenValid()).toBe(true);
    });

    it('devrait retourner false pour un token expiré', () => {
      storageMock.getString.mockReturnValue(EXPIRED_TOKEN);
      expect(service.isTokenValid()).toBe(false);
    });

    it('devrait retourner false pour un token malformé', () => {
      storageMock.getString.mockReturnValue('malformed.token');
      expect(service.isTokenValid()).toBe(false);
    });
  });

  // ── getAccessToken() ────────────────────────────────────────────────────────

  describe('getAccessToken()', () => {
    it('devrait retourner null si aucun token', () => {
      storageMock.getString.mockReturnValue(null);
      expect(service.getAccessToken()).toBeNull();
    });

    it('devrait retourner le token stocké', () => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
      expect(service.getAccessToken()).toBe(VALID_TOKEN);
    });
  });

  // ── getTokenRemainingMs() ───────────────────────────────────────────────────

  describe('getTokenRemainingMs()', () => {
    it('devrait retourner 0 si aucun expiry stocké', () => {
      storageMock.get.mockReturnValue(null);
      expect(service.getTokenRemainingMs()).toBe(0);
    });

    it('devrait retourner un entier positif pour un expiry futur', () => {
      const futureExpiry = Date.now() + 60_000; // +1 min
      storageMock.get.mockReturnValue(futureExpiry);
      const remaining = service.getTokenRemainingMs();
      expect(remaining).toBeGreaterThan(0);
      expect(remaining).toBeLessThanOrEqual(60_000);
    });

    it('devrait retourner 0 pour un expiry passé', () => {
      storageMock.get.mockReturnValue(Date.now() - 1000);
      expect(service.getTokenRemainingMs()).toBe(0);
    });
  });

  // ── getUsernameFromToken() ──────────────────────────────────────────────────

  describe('getUsernameFromToken()', () => {
    it('devrait retourner une chaîne vide si aucun token', () => {
      storageMock.getString.mockReturnValue(null);
      expect(service.getUsernameFromToken()).toBe('');
    });

    it('devrait retourner le preferred_username depuis le token', () => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
      expect(service.getUsernameFromToken()).toBe('testuser');
    });
  });

  // ── getUserRoles() ──────────────────────────────────────────────────────────

  describe('getUserRoles()', () => {
    it('devrait retourner un tableau vide si aucun token', () => {
      storageMock.getString.mockReturnValue(null);
      expect(service.getUserRoles()).toEqual([]);
    });

    it('devrait retourner les rôles depuis realm_access', () => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
      const roles = service.getUserRoles();
      expect(roles).toContain('ROLE_USER');
      expect(roles).toContain('offline_access');
    });

    it('devrait fusionner realm_access.roles et roles racine sans doublons', () => {
      storageMock.getString.mockReturnValue(ADMIN_TOKEN);
      const roles = service.getUserRoles();

      // ROLE_ADMIN est dans realm_access ET dans roles → doit n'apparaître qu'une fois
      const adminCount = roles.filter(r => r === 'ROLE_ADMIN').length;
      expect(adminCount).toBe(1);
      expect(roles).toContain('ROLE_USER');
    });

    it('devrait retourner un tableau vide pour un token malformé', () => {
      storageMock.getString.mockReturnValue('invalid.token.here');
      expect(service.getUserRoles()).toEqual([]);
    });
  });

  // ── hasRole() ───────────────────────────────────────────────────────────────

  describe('hasRole()', () => {
    beforeEach(() => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
    });

    it('devrait retourner true si l\'utilisateur possède le rôle', () => {
      expect(service.hasRole('ROLE_USER')).toBe(true);
    });

    it('devrait retourner false si l\'utilisateur ne possède pas le rôle', () => {
      expect(service.hasRole('ROLE_ADMIN')).toBe(false);
    });

    it('devrait retourner true si au moins un des rôles donnés est présent', () => {
      expect(service.hasRole('ROLE_ADMIN', 'ROLE_USER')).toBe(true);
    });

    it('devrait retourner false si aucun des rôles n\'est présent', () => {
      expect(service.hasRole('ROLE_ADMIN', 'ROLE_SUPERUSER')).toBe(false);
    });
  });

  // ── isAdmin() ───────────────────────────────────────────────────────────────

  describe('isAdmin()', () => {
    it('devrait retourner false pour un utilisateur standard', () => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
      expect(service.isAdmin()).toBe(false);
    });

    it('devrait retourner true pour un utilisateur admin', () => {
      storageMock.getString.mockReturnValue(ADMIN_TOKEN);
      expect(service.isAdmin()).toBe(true);
    });
  });

  // ── getUserInfo() ───────────────────────────────────────────────────────────

  describe('getUserInfo()', () => {
    it('devrait faire un GET vers le userinfo endpoint avec un Bearer token', () => {
      storageMock.getString.mockReturnValue(VALID_TOKEN);
      service.getUserInfo().subscribe();

      const req = httpMock.expectOne(environment.keycloak.userInfoEndpoint);
      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${VALID_TOKEN}`);
      req.flush({ sub: 'user-123' });
    });
  });

  // ── refreshToken() ──────────────────────────────────────────────────────────

  describe('refreshToken()', () => {
    it('devrait faire un POST vers le token endpoint avec grant_type=refresh_token', () => {
      storageMock.getString.mockImplementation((key: StorageKey) =>
        key === StorageKey.REFRESH_TOKEN ? 'my-refresh-token' : null
      );

      service.refreshToken().subscribe();

      const req = httpMock.expectOne(environment.keycloak.tokenEndpoint);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toContain('grant_type=refresh_token');
      expect(req.request.body).toContain('refresh_token=my-refresh-token');
      req.flush(MOCK_TOKEN_RESPONSE);
    });

    it('devrait appeler saveSession() avec la réponse', () => {
      storageMock.getString.mockReturnValue('existing-refresh');
      const saveSessionSpy = vi.spyOn(service, 'saveSession');

      service.refreshToken().subscribe();
      httpMock.expectOne(environment.keycloak.tokenEndpoint).flush(MOCK_TOKEN_RESPONSE);

      expect(saveSessionSpy).toHaveBeenCalledWith(MOCK_TOKEN_RESPONSE);
    });
  });

  // ── logout() ────────────────────────────────────────────────────────────────

  describe('logout()', () => {
    it('devrait appeler performCleanLogout immédiatement si pas de refresh token', () => {
      storageMock.getString.mockReturnValue(null);
      const spy = vi.spyOn(service, 'performCleanLogout');

      service.logout().subscribe();

      expect(spy).toHaveBeenCalled();
      httpMock.expectNone(environment.keycloak.logoutEndpoint);
    });

    it('devrait faire un POST vers le logout endpoint avec le refresh token', () => {
      storageMock.getString.mockImplementation((key: StorageKey) =>
        key === StorageKey.REFRESH_TOKEN ? 'my-refresh' : null
      );

      service.logout().subscribe();

      const req = httpMock.expectOne(environment.keycloak.logoutEndpoint);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toContain('refresh_token=my-refresh');
      req.flush({});
    });

    it('devrait appeler performCleanLogout même si Keycloak retourne une erreur', () => {
      storageMock.getString.mockReturnValue('some-refresh');
      const spy = vi.spyOn(service, 'performCleanLogout');

      service.logout().subscribe();
      httpMock.expectOne(environment.keycloak.logoutEndpoint)
              .flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      expect(spy).toHaveBeenCalled();
    });
  });

  // ── performCleanLogout() ────────────────────────────────────────────────────

  describe('performCleanLogout()', () => {
    it('devrait effacer la session (toutes les clés BOC_)', () => {
      service.performCleanLogout();
      expect(storageMock.clearSession).toHaveBeenCalled();
    });

    it('devrait réinitialiser currentUser à null', () => {
      service.saveSession(MOCK_TOKEN_RESPONSE);
      expect(service.currentUser()).not.toBeNull();

      service.performCleanLogout();
      expect(service.currentUser()).toBeNull();
    });

    it('devrait émettre false sur sessionExpired$', () => {
      let lastValue: boolean | undefined;
      service.sessionExpired$.subscribe(v => (lastValue = v));

      // Simuler une expiration de session
      (service as any).sessionExpiredSubject.next(true);
      expect(lastValue).toBe(true);

      service.performCleanLogout();
      expect(lastValue).toBe(false);
    });

    it('devrait naviguer vers /auth/login si on n\'y est pas déjà', async () => {
      vi.useFakeTimers();
      Object.defineProperty(router, 'url', { get: () => '/dashboard', configurable: true });

      service.performCleanLogout();
      await vi.runAllTimersAsync(); // flush le setTimeout(100ms)

      expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
      vi.useRealTimers();
    });

    it('ne devrait pas naviguer si on est déjà sur /auth/login', async () => {
      vi.useFakeTimers();
      Object.defineProperty(router, 'url', { get: () => '/auth/login', configurable: true });

      service.performCleanLogout();
      await vi.runAllTimersAsync();

      expect(router.navigate).not.toHaveBeenCalled();
      vi.useRealTimers();
    });

    it('ne devrait pas s\'exécuter deux fois en parallèle (guard isLoggingOut)', () => {
      // Premier appel
      service.performCleanLogout();
      // Deuxième appel immédiat (isLoggingOut = true)
      service.performCleanLogout();

      // clearSession ne doit être appelé qu'une seule fois
      expect(storageMock.clearSession).toHaveBeenCalledTimes(1);
    });
  });

  // ── sessionExpired$ ─────────────────────────────────────────────────────────

  describe('sessionExpired$', () => {
    it('devrait émettre false par défaut', () => {
      let emitted: boolean | undefined;
      service.sessionExpired$.subscribe(v => (emitted = v));
      expect(emitted).toBe(false);
    });
  });
});
