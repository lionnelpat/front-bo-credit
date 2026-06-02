import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { APP_VERSION } from '@/environnements/version';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AppMenuitemComponent } from '@/app/layout/component/menuitem/app.menuitem.component';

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
        label: 'Accueil',
        items: [
          { label: 'Tableau de bord', icon: 'pi pi-fw pi-home', routerLink: ['/'] }
        ]
      },
      {
        label: 'Crédit',
        items: [
          { label: 'Dossiers', icon: 'pi pi-fw pi-folder', routerLink: ['/credit/dossiers'] },
          { label: 'Demandes', icon: 'pi pi-fw pi-file-plus', routerLink: ['/credit/demandes'] },
          { label: 'Décisions', icon: 'pi pi-fw pi-check-circle', routerLink: ['/credit/decisions'] },
        ]
      },
      {
        label: 'Administration',
        items: [
          { label: 'Utilisateurs', icon: 'pi pi-fw pi-users', routerLink: ['/admin/users'] },
          { label: 'Paramètres', icon: 'pi pi-fw pi-cog', routerLink: ['/admin/settings'] },
        ]
      },
      {
        label: 'Compte',
        items: [
          { label: 'Connexion', icon: 'pi pi-fw pi-sign-in', routerLink: ['/auth/login'] }
        ]
      }
    ];
  }
}
