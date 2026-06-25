import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AppMenuitemComponent } from '@/app/layout/component/menuitem/app.menuitem.component';
import { APP_VERSION } from '@/environments/version';

@Component({
  selector: 'app-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AppMenuitemComponent, RouterModule],
  standalone: true,
  styleUrl: 'app.menu.component.scss',
  templateUrl: 'app.menu.component.html',
})
export class AppMenuComponent implements OnInit {
  model: MenuItem[] = [];
  appVersion = APP_VERSION;

  readonly layoutService = inject(LayoutService);

  ngOnInit() {
    this.model = [
      {
        label: 'Pilotage',
        items: [
          { label: 'Tableau de bord', icon: 'pi pi-fw pi-objects-column', routerLink: ['/dashboard'] },
          { label: 'Simulations', icon: 'pi pi-fw pi-calculator', routerLink: ['/simulations'] },
          // { label: 'Leads / Prospects', icon: 'pi pi-fw pi-users', routerLink: ['/leads'] },
        ]
      },
      {
        label: 'Administration',
        items: [
          { label: 'Conventions',      icon: 'pi pi-fw pi-file', routerLink: ['/conventions'] },
          { label: 'Types crédits', icon: 'pi pi-fw pi-money-bill',      routerLink: ['/types-credit'] },
          { label: 'Crédits',      icon: 'pi pi-fw pi-credit-card', routerLink: ['/credits'] },
          { label: 'Pays',         icon: 'pi pi-fw pi-globe',       routerLink: ['/pays'] },

        ]
      },
      {
        label: '',
        items: [
          // { label: 'Utilisateurs', icon: 'pi pi-fw pi-users', routerLink: ['/admin/users'] },
          // { label: 'Paramètres', icon: 'pi pi-fw pi-cog', routerLink: ['/admin/settings'] },
        ]
      },
      {
        label: '',
        items: [
          // { label: 'Connexion', icon: 'pi pi-fw pi-sign-in', routerLink: ['/auth/login'] }
        ]
      }
    ];
  }
}
