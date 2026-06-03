import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '@/app/core/services/auth/auth.service';
import { MessageService } from 'primeng/api';
import { environment } from '@/environments/environment';
import { InputPasswordComponent } from '@/app/shared/components/input-password/input-password.component';
import { InputTextComponent } from '@/app/shared/components/input-text/input-text.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  providers: [MessageService],
  imports: [
    RouterModule,
    ButtonModule,
    ToastModule,
    CheckboxModule,
    InputTextModule,
    ReactiveFormsModule,
    InputPasswordComponent,
    InputTextComponent,
  ]
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly isProd = environment.production;

  submitted = false;
  loading = false;

  readonly form = new FormGroup({
    username: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
  });

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid) return;

    this.loading = true;
    const { username, password } = this.form.getRawValue();

    this.authService.authenticate(username, password).subscribe({
      next: (response) => {
        this.authService.saveSession(response);
        this.messageService.add({ key: 'login', severity: 'success', detail: 'Connexion réussie !' });
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.loading = false;
        this.messageService.add({ key: 'login', severity: 'error', detail: 'Identifiants incorrects !' });
      },
      complete: () => { this.loading = false; }
    });
  }

  fillDemoAccount(role: string): void {
    const accounts: Record<string, { username: string; password: string }> = {
      admin:      { username: 'pasteur@credit.co',          password: 'password' },
      controller: { username: 'moukone@cbao.bf',         password: 'test123' },
      auditor:    { username: 'auditeur@cbao.bf',        password: 'Auditor123!' },
      manager:    { username: 'gestionnaire@cbao.sn',    password: 'Manager123!' },
    };

    if (accounts[role]) {
      this.form.patchValue(accounts[role]);
      this.submitted = false;
    }
  }
}
