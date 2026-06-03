import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { RippleModule } from 'primeng/ripple';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, CheckboxModule, InputTextModule, PasswordModule, FormsModule, RouterModule, RippleModule],
  template: `
    <div class="bg-surface-50 flex items-center justify-center min-h-screen min-w-screen overflow-hidden">
      <div class="flex flex-col items-center justify-center">
        <div style="border-radius: 56px; padding: 0.3rem; background: linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)">
          <div class="w-full bg-surface-0 py-20 px-8 sm:px-20" style="border-radius: 53px">
            <div class="text-center mb-8">
              <i class="pi pi-credit-card" style="font-size: 3rem; color: var(--primary-color)"></i>
              <div class="text-surface-900 text-3xl font-medium mb-4 mt-4">Backoffice Crédit</div>
              <span class="text-muted-color font-medium">Connectez-vous pour continuer</span>
            </div>
            <div>
              <label for="username" class="block text-surface-900 text-xl font-medium mb-2">Identifiant</label>
              <input pInputText id="username" type="text" placeholder="Votre identifiant" class="w-full md:w-120 mb-8" [(ngModel)]="username" />
              <label for="password1" class="block text-surface-900 font-medium text-xl mb-2">Mot de passe</label>
              <p-password id="password1" [(ngModel)]="password" placeholder="Votre mot de passe" [toggleMask]="true" styleClass="mb-4" [fluid]="true" [feedback]="false" />
              <p-button label="Se connecter" styleClass="w-full" routerLink="/auth/login" />
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class Login {
  username = '';
  password = '';
}
