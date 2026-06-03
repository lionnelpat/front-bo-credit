import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '@/app/core/services/auth/auth.service';
import { InputPasswordComponent } from '@/app/shared/components/input-password/input-password.component';

@Component({
  selector: 'app-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ButtonDirective,
    InputPasswordComponent,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent {
  private readonly authService = inject(AuthService);
  readonly messageService = inject(MessageService);

  loading = false;
  submitted = false;
  passwordMismatch = false;

  readonly changePasswordForm = new FormGroup({
    oldPassword:     new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    newPassword:     new FormControl<string>('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] }),
    confirmPassword: new FormControl<string>('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] }),
  });

  // Typed getters — évite les `.get('x')` qui retournent AbstractControl | null
  get oldPasswordCtrl()     { return this.changePasswordForm.controls.oldPassword; }
  get newPasswordCtrl()     { return this.changePasswordForm.controls.newPassword; }
  get confirmPasswordCtrl() { return this.changePasswordForm.controls.confirmPassword; }

  getNewPasswordErrorMessage(): string {
    if (this.newPasswordCtrl.hasError('required'))   return 'Le mot de passe est requis';
    if (this.newPasswordCtrl.hasError('minlength'))  return 'Le mot de passe doit contenir au moins 8 caractères';
    return '';
  }

  getConfirmPasswordErrorMessage(): string {
    if (this.confirmPasswordCtrl.hasError('required'))  return 'La confirmation est requise';
    if (this.confirmPasswordCtrl.hasError('minlength')) return 'Le mot de passe doit contenir au moins 8 caractères';
    return '';
  }

  onSubmit(): void {
    this.submitted = true;

    const { newPassword, confirmPassword, oldPassword } = this.changePasswordForm.getRawValue();

    if (newPassword !== confirmPassword) {
      this.passwordMismatch = true;
      this.messageService.add({ key: 'changePassword', severity: 'error', detail: 'Les mots de passe ne correspondent pas' });
      return;
    }
    this.passwordMismatch = false;

    if (this.changePasswordForm.invalid) return;

    this.loading = true;
    const username = this.authService.getUsernameFromToken();

    this.authService.authenticate(username, oldPassword).subscribe({
      next: () => {
        this.authService.getUserInfo().subscribe(user => {
          this.authService.changePassword(user.sub, newPassword).subscribe({
            next: () => {
              this.loading = false;
              this.messageService.add({ key: 'changePassword', severity: 'success', detail: 'Mot de passe changé avec succès !' });
              this.changePasswordForm.reset();
              this.submitted = false;
            },
            error: () => {
              this.loading = false;
              this.messageService.add({ key: 'changePassword', severity: 'error', detail: 'Une erreur est survenue lors du changement du mot de passe.' });
            }
          });
        });
      },
      error: () => {
        this.loading = false;
        this.messageService.add({ key: 'changePassword', severity: 'error', detail: 'Le mot de passe actuel saisi est incorrect.' });
      }
    });
  }
}
