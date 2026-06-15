import { Routes } from '@angular/router';

export const CREDITS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/credits-list/credits-list.component').then(
        (m) => m.CreditsListComponent
      ),
    title: 'Gestion des produits — BO Crédit',
  },
];
