import { Routes } from '@angular/router';

export const PAYS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/pays-list/pays-list.component').then(
        (m) => m.PaysListComponent
      ),
    title: 'Pays — BO Crédit',
  },
];
