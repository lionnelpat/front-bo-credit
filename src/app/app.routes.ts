import { Routes } from '@angular/router';
import { AppLayout } from './layout/component/app.layout';
import { Dashboard } from './pages/dashboard/dashboard';
import { Notfound } from './pages/notfound/notfound';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Redirection initiale → login
  {
    path: '',
    redirectTo: 'auth/login',
    pathMatch: 'full'
  },

  // Routes protégées — shell avec sidebar/topbar
  {
    path: '',
    component: AppLayout,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard, title: 'Tableau de bord — BO Crédit' },
      {
        path: 'types-credit',
        loadChildren: () =>
          import('./features/types-credit/types-credit.routes').then(
            (m) => m.TYPES_CREDIT_ROUTES
          ),
      },
      {
        path: 'credits',
        loadChildren: () =>
          import('./features/credits/credits.routes').then(
            (m) => m.CREDITS_ROUTES
          ),
      },
      { path: 'pages', loadChildren: () => import('./pages/pages.routes') }
    ]
  },

  // Authentification — hors shell
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes')
  },

  // Pages utilitaires
  { path: 'notfound', component: Notfound },
  { path: '**', redirectTo: '/notfound' }
];
