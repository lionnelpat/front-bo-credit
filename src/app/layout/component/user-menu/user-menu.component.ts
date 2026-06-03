import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AvatarModule } from 'primeng/avatar';
import { PopoverModule } from 'primeng/popover';
import { Popover } from 'primeng/popover';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { AuthService } from '@/app/core/services/auth/auth.service';

@Component({
  selector: 'app-user-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, AvatarModule, PopoverModule, ButtonModule, DividerModule],
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.scss',
})
export class UserMenuComponent {
  private readonly authService = inject(AuthService);
  private readonly router      = inject(Router);

  @ViewChild('userPopover') userPopover!: Popover;

  /** Utilisateur courant (signal venant de AuthService). */
  readonly user = this.authService.currentUser;

  /** Initiales affichées dans l'avatar (ex: "PL" pour Patrick Lionnel). */
  readonly initials = computed(() => {
    const u = this.user();
    if (!u) return '?';
    const first = u.firstName?.charAt(0)?.toUpperCase() ?? '';
    const last  = u.lastName?.charAt(0)?.toUpperCase()  ?? '';
    return first + last || u.username?.charAt(0)?.toUpperCase() || '?';
  });

  /** Nom complet ou username si pas de prénom/nom. */
  readonly displayName = computed(() => {
    const u = this.user();
    if (!u) return '';
    const full = `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim();
    return full || u.username;
  });

  /** Email ou username comme sous-titre. */
  readonly displayEmail = computed(() => this.user()?.email ?? this.user()?.username ?? '');

  /** Rôle principal affiché (premier rôle métier, filtre les rôles Keycloak techniques). */
  readonly primaryRole = computed(() => {
    const roles = this.user()?.roles ?? [];
    const business = roles.find(r =>
      !['offline_access', 'uma_authorization', 'default-roles-cbao-apps'].includes(r)
    );
    return business ?? '';
  });

  togglePopover(event: MouseEvent): void {
    this.userPopover.toggle(event);
  }

  logout(): void {
    this.userPopover.hide();
    this.authService.logout().subscribe({
      complete: () => this.router.navigate(['/auth/login']),
      error:    () => this.authService.performCleanLogout(),
    });
  }
}
