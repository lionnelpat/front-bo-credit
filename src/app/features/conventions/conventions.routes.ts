import { Routes } from '@angular/router';

export const CONVENTIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/conventions-list/conventions-list.component').then(
        (m) => m.ConventionsListComponent
      ),
    title: 'Conventions — BO Crédit',
  },
];
