import { Routes } from '@angular/router';

export const TYPES_CREDIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/types-credit-list/types-credit-list.component').then(
        (m) => m.TypesCreditListComponent
      ),
    title: 'Types de crédits — BO Crédit',
  },
];
