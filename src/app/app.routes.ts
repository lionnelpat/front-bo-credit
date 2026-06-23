import { Routes } from '@angular/router';
import { AppLayout } from './layout/component/app.layout';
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
      {
        path: 'dashboard',
        title: 'Tableau de bord — BO Crédit',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          ),
      },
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
      {
        path: 'conventions',
        loadChildren: () =>
          import('./features/conventions/conventions.routes').then(
            (m) => m.CONVENTIONS_ROUTES
          ),
      },
      {
        path: 'simulations',
        loadChildren: () =>
          import('./features/simulations/simulations.routes').then(
            (m) => m.SIMULATIONS_ROUTES
          ),
      },
      {
        path: 'leads',
        loadChildren: () =>
          import('./features/leads/leads.routes').then(
            (m) => m.LEADS_ROUTES
          ),
      },
      {
        path: 'pays',
        loadChildren: () =>
          import('./features/pays/pays.routes').then(
            (m) => m.PAYS_ROUTES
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
