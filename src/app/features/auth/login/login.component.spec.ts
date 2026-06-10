import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '@/app/core/services/auth/auth.service';
import { MessageService } from 'primeng/api';

// ── Helpers ───────────────────────────────────────────────────────────────────
const MOCK_TOKEN_RESPONSE = {
  access_token: 'fake.jwt.token',
  refresh_token: 'refresh-abc',
  expires_in: 3600,
  token_type: 'Bearer',
};

function createAuthServiceMock() {
  return {
    authenticate: vi.fn(),
    saveSession:  vi.fn(),
    currentUser:  { set: vi.fn() },
  };
}

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let authService: ReturnType<typeof createAuthServiceMock>;
  let router: Router;
  let messageService: MessageService;

  beforeEach(async () => {
    authService = createAuthServiceMock();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        MessageService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    messageService = TestBed.inject(MessageService);
    fixture.detectChanges();
  });

  // ── Rendu ──────────────────────────────────────────────────────────────────

  it('devrait créer le composant', () => {
    expect(component).toBeTruthy();
  });

  it('devrait initialiser le formulaire avec des champs vides', () => {
    expect(component.form.controls.username.value).toBe('');
    expect(component.form.controls.password.value).toBe('');
  });

  it('submitted devrait être false au démarrage', () => {
    expect(component.submitted).toBe(false);
  });

  it('loading devrait être false au démarrage', () => {
    expect(component.loading).toBe(false);
  });

  // ── Validation ─────────────────────────────────────────────────────────────

  it('devrait marquer submitted=true et ne pas appeler authenticate si formulaire invalide', () => {
    authService.authenticate.mockReturnValue(of(MOCK_TOKEN_RESPONSE));

    component.onSubmit();

    expect(component.submitted).toBe(true);
    expect(authService.authenticate).not.toHaveBeenCalled();
  });

  it('devrait considérer le formulaire invalide si username est vide', () => {
    component.form.patchValue({ username: '', password: 'password' });
    expect(component.form.invalid).toBe(true);
  });

  it('devrait considérer le formulaire invalide si password est vide', () => {
    component.form.patchValue({ username: 'user', password: '' });
    expect(component.form.invalid).toBe(true);
  });

  it('devrait considérer le formulaire valide si les deux champs sont remplis', () => {
    component.form.patchValue({ username: 'user', password: 'password' });
    expect(component.form.valid).toBe(true);
  });

  // ── Soumission réussie ────────────────────────────────────────────────────

  it('devrait appeler authService.authenticate avec username et password', () => {
    authService.authenticate.mockReturnValue(of(MOCK_TOKEN_RESPONSE));
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.form.patchValue({ username: 'alice', password: 'secret' });
    component.onSubmit();

    expect(authService.authenticate).toHaveBeenCalledWith('alice', 'secret');
    navigateSpy.mockRestore();
  });

  it('devrait appeler authService.saveSession avec la réponse token', () => {
    authService.authenticate.mockReturnValue(of(MOCK_TOKEN_RESPONSE));
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.form.patchValue({ username: 'alice', password: 'secret' });
    component.onSubmit();

    expect(authService.saveSession).toHaveBeenCalledWith(MOCK_TOKEN_RESPONSE);
  });

  it('devrait naviguer vers /dashboard après une connexion réussie', () => {
    authService.authenticate.mockReturnValue(of(MOCK_TOKEN_RESPONSE));
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.form.patchValue({ username: 'alice', password: 'secret' });
    component.onSubmit();

    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
    navigateSpy.mockRestore();
  });

  it('devrait remettre loading=false après succès', () => {
    authService.authenticate.mockReturnValue(of(MOCK_TOKEN_RESPONSE));
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.form.patchValue({ username: 'alice', password: 'secret' });
    component.onSubmit();

    expect(component.loading).toBe(false);
  });

  // ── Soumission échouée ────────────────────────────────────────────────────

  it('devrait remettre loading=false en cas d\'erreur', () => {
    authService.authenticate.mockReturnValue(throwError(() => new Error('401')));

    component.form.patchValue({ username: 'alice', password: 'wrong' });
    component.onSubmit();

    expect(component.loading).toBe(false);
  });

  it('ne devrait pas naviguer en cas d\'erreur d\'authentification', () => {
    authService.authenticate.mockReturnValue(throwError(() => new Error('401')));
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.form.patchValue({ username: 'alice', password: 'wrong' });
    component.onSubmit();

    expect(navigateSpy).not.toHaveBeenCalled();
    navigateSpy.mockRestore();
  });

  // ── fillDemoAccount ────────────────────────────────────────────────────────

  describe('fillDemoAccount()', () => {
    it('devrait pré-remplir les identifiants admin', () => {
      component.fillDemoAccount('admin');
      expect(component.form.controls.username.value).toBe('pasteur@credit.co');
      expect(component.form.controls.password.value).toBe('password');
    });

    it('devrait pré-remplir les identifiants manager', () => {
      component.fillDemoAccount('manager');
      expect(component.form.controls.username.value).toBe('gestionnaire@cbao.sn');
    });

    it('devrait remettre submitted=false après le pré-remplissage', () => {
      component.submitted = true;
      component.fillDemoAccount('admin');
      expect(component.submitted).toBe(false);
    });

    it('ne devrait rien faire pour un rôle inconnu', () => {
      component.form.patchValue({ username: 'initial', password: 'init' });
      component.fillDemoAccount('unknown_role');
      expect(component.form.controls.username.value).toBe('initial');
    });
  });
});
