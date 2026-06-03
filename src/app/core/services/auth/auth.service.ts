import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, finalize, Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { JwtHelperService } from '@auth0/angular-jwt';
import { environment } from '@/environments/environment';
import { UserInfo } from '@/app/core/interfaces/user.interface';
import { LocalStorageService } from '@/app/core/services/storage/local-storage.service';
import { StorageKey } from '@/app/core/services/storage/storage-key.enum';

// ── Payload Keycloak attendu ──────────────────────────────────────────────────
interface KeycloakTokenPayload {
  sub: string;
  preferred_username?: string;
  email?: string;
  given_name?: string;
  family_name?: string;
  codeBanque?: string;
  codeMembre?: string;
  exp: number;
  realm_access?: { roles: string[] };
  roles?: string[];
}

// ── Réponse token Keycloak ─────────────────────────────────────────────────
interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  // ── Dépendances ─────────────────────────────────────────────────────────────
  private readonly http            = inject(HttpClient);
  private readonly router          = inject(Router);
  private readonly storage         = inject(LocalStorageService);
  private readonly jwtHelper       = new JwtHelperService();

  // ── Config Keycloak ─────────────────────────────────────────────────────────
  private readonly tokenEndpoint  = environment.keycloak.tokenEndpoint;
  private readonly logoutEndpoint = environment.keycloak.logoutEndpoint;
  private readonly clientId       = environment.keycloak.clientId;
  private readonly clientSecret   = environment.keycloak.clientSecret;
  private readonly grantType      = environment.keycloak.grantType;
  private readonly adminEndpoint  = environment.keycloak.adminEndpoint;

  // ── État réactif ─────────────────────────────────────────────────────────────
  /** Utilisateur courant (signal, `null` si non connecté). */
  readonly currentUser = signal<UserInfo | null>(this._loadUserFromStorage());

  private readonly sessionExpiredSubject = new BehaviorSubject<boolean>(false);
  readonly sessionExpired$ = this.sessionExpiredSubject.asObservable();

  // ── Inactivité ──────────────────────────────────────────────────────────────
  private readonly maxInactivityMs = 30 * 60 * 1000; // 30 min
  private inactivityTimer: ReturnType<typeof setTimeout> | null = null;
  private isLoggingOut = false;

  constructor() {
    this._initInactivityTracking();
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Authentification
  // ══════════════════════════════════════════════════════════════════════════════

  /** Envoie les credentials à Keycloak et retourne la réponse brute. */
  authenticate(username: string, password: string): Observable<TokenResponse> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new HttpParams()
      .set('client_id',     this.clientId)
      .set('client_secret', this.clientSecret)
      .set('grant_type',    this.grantType)
      .set('username',      username)
      .set('password',      password);

    return this.http.post<TokenResponse>(this.tokenEndpoint, body.toString(), { headers });
  }

  /**
   * Sauvegarde la session après un login réussi :
   * - stocke les tokens via LocalStorageService
   * - décode le JWT → extrait les infos utilisateur
   * - met à jour le signal `currentUser`
   */
  saveSession(response: TokenResponse): void {
    // 1. Stocker les tokens (strings bruts)
    this.storage.set(StorageKey.ACCESS_TOKEN,  response.access_token);
    this.storage.set(StorageKey.REFRESH_TOKEN, response.refresh_token);

    // 2. Stocker l'expiry pour affichage UX (la validation réelle utilise le token)
    const expiryMs = Date.now() + response.expires_in * 1000;
    this.storage.set(StorageKey.TOKEN_EXPIRY, expiryMs);

    // 3. Décoder le token → extraire les infos utilisateur
    const userInfo = this._decodeUserFromToken(response.access_token);
    if (userInfo) {
      this.storage.set(StorageKey.USER_INFO, userInfo);
      this.currentUser.set(userInfo);
    }

    // 4. Relancer le tracking d'inactivité
    this._resetInactivityTimer();
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Token & session
  // ══════════════════════════════════════════════════════════════════════════════

  /** Vérifie si le token courant est valide et non expiré. */
  isTokenValid(): boolean {
    const token = this.storage.getString(StorageKey.ACCESS_TOKEN);
    if (!token) return false;
    try {
      return !this.jwtHelper.isTokenExpired(token);
    } catch {
      return false;
    }
  }

  /** Retourne l'access token ou `null`. */
  getAccessToken(): string | null {
    return this.storage.getString(StorageKey.ACCESS_TOKEN);
  }

  /** Durée restante avant expiration en millisecondes (0 si expiré/absent). */
  getTokenRemainingMs(): number {
    const expiry = this.storage.get<number>(StorageKey.TOKEN_EXPIRY);
    if (!expiry) return 0;
    return Math.max(0, expiry - Date.now());
  }

  /** Renouvelle le token via le refresh_token. */
  refreshToken(): Observable<TokenResponse> {
    const refreshToken = this.storage.getString(StorageKey.REFRESH_TOKEN) ?? '';
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new HttpParams()
      .set('client_id',     this.clientId)
      .set('client_secret', this.clientSecret)
      .set('grant_type',    'refresh_token')
      .set('refresh_token', refreshToken);

    return this.http.post<TokenResponse>(this.tokenEndpoint, body.toString(), { headers }).pipe(
      tap(response => this.saveSession(response))
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Utilisateur courant
  // ══════════════════════════════════════════════════════════════════════════════

  /** Retourne l'username depuis le token ou ''. */
  getUsernameFromToken(): string {
    const token = this.storage.getString(StorageKey.ACCESS_TOKEN);
    if (!token) return '';
    try {
      const payload = this.jwtHelper.decodeToken<KeycloakTokenPayload>(token);
      return payload?.preferred_username ?? '';
    } catch {
      return '';
    }
  }

  /** Retourne les rôles de l'utilisateur (realm_access.roles + roles racine). */
  getUserRoles(): string[] {
    const token = this.storage.getString(StorageKey.ACCESS_TOKEN);
    if (!token) return [];
    try {
      const payload = this.jwtHelper.decodeToken<KeycloakTokenPayload>(token);
      const realmRoles = payload?.realm_access?.roles ?? [];
      const rootRoles  = payload?.roles ?? [];
      return Array.from(new Set([...realmRoles, ...rootRoles]));
    } catch {
      return [];
    }
  }

  /** Vérifie si l'utilisateur possède au moins l'un des rôles indiqués. */
  hasRole(...roles: string[]): boolean {
    const userRoles = this.getUserRoles();
    return roles.some(r => userRoles.includes(r));
  }

  isAdmin(): boolean {
    return this.hasRole('ROLE_ADMIN');
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // API Keycloak — utilisateur / mot de passe
  // ══════════════════════════════════════════════════════════════════════════════

  getUserInfo(): Observable<{ sub: string; [key: string]: unknown }> {
    const token = this.storage.getString(StorageKey.ACCESS_TOKEN);
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return this.http.get<{ sub: string }>(environment.keycloak.userInfoEndpoint, { headers });
  }

  changePassword(userId: string, newPassword: string): Observable<void> {
    const token = this.storage.getString(StorageKey.ACCESS_TOKEN);
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });
    return this.http.put<void>(
      `${this.adminEndpoint}/${userId}/reset-password`,
      { type: 'password', value: newPassword, temporary: false },
      { headers }
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Déconnexion
  // ══════════════════════════════════════════════════════════════════════════════

  /**
   * Déconnexion complète :
   * 1. Révoque le refresh_token côté Keycloak
   * 2. Nettoie le storage local
   * 3. Redirige vers /auth/login
   */
  logout(): Observable<unknown> {
    const refreshToken = this.storage.getString(StorageKey.REFRESH_TOKEN);

    if (!refreshToken) {
      this.performCleanLogout();
      return of(null);
    }

    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new HttpParams()
      .set('client_id',     this.clientId)
      .set('client_secret', this.clientSecret)
      .set('refresh_token', refreshToken);

    return this.http.post(this.logoutEndpoint, body.toString(), { headers }).pipe(
      catchError(() => of(null)), // Même en cas d'erreur Keycloak → on nettoie
      finalize(() => this.performCleanLogout())
    );
  }

  /** Nettoie le storage et navigue vers le login. */
  performCleanLogout(): void {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;

    // Arrêter le tracking d'inactivité
    this._clearInactivityTimer();

    // Supprimer TOUTES les clés de l'app (préfixe BOC_)
    this.storage.clearSession();

    // Réinitialiser le signal utilisateur
    this.currentUser.set(null);

    // Réinitialiser le sujet session expirée
    this.sessionExpiredSubject.next(false);

    const currentUrl = this.router.url;
    if (!currentUrl.includes('/auth/login')) {
      setTimeout(() => {
        this.router.navigate(['/auth/login']).finally(() => {
          this.isLoggingOut = false;
        });
      }, 100);
    } else {
      this.isLoggingOut = false;
    }
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Privé — helpers
  // ══════════════════════════════════════════════════════════════════════════════

  /** Decode le JWT et construit un objet `UserInfo`. */
  private _decodeUserFromToken(token: string): UserInfo | null {
    try {
      const payload = this.jwtHelper.decodeToken<KeycloakTokenPayload>(token);
      if (!payload) return null;

      const realmRoles = payload.realm_access?.roles ?? [];
      const rootRoles  = payload.roles ?? [];
      const roles      = Array.from(new Set([...realmRoles, ...rootRoles]));

      return {
        username:    payload.preferred_username ?? payload.sub ?? '',
        email:       payload.email       ?? '',
        firstName:   payload.given_name  ?? '',
        lastName:    payload.family_name ?? '',
        codeBanque:  payload.codeBanque  ?? '',
        codeMembre:  payload.codeMembre  ?? '',
        roles,
        isAdmin:     roles.includes('ROLE_ADMIN'),
      };
    } catch (error) {
      console.error('[AuthService] Impossible de décoder le token:', error);
      return null;
    }
  }

  /** Charge l'utilisateur depuis le storage au démarrage (persistance entre refreshes). */
  private _loadUserFromStorage(): UserInfo | null {
    if (!this.isTokenValid()) return null;
    return this.storage.get<UserInfo>(StorageKey.USER_INFO);
  }

  // ── Inactivité ──────────────────────────────────────────────────────────────

  private _initInactivityTracking(): void {
    if (typeof window === 'undefined') return;
    ['mousemove', 'keydown', 'click', 'touchstart'].forEach(event =>
      window.addEventListener(event, () => this._resetInactivityTimer(), { passive: true })
    );
    this._resetInactivityTimer();
  }

  private _resetInactivityTimer(): void {
    this._clearInactivityTimer();
    this.inactivityTimer = setTimeout(() => this._onInactivityExpired(), this.maxInactivityMs);
  }

  private _clearInactivityTimer(): void {
    if (this.inactivityTimer !== null) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }

  private _onInactivityExpired(): void {
    if (this.router.url === '/auth/login') return;
    if (this.isTokenValid()) {
      this._resetInactivityTimer(); // Token encore valide → reset
    } else {
      this.sessionExpiredSubject.next(true);
    }
  }
}
