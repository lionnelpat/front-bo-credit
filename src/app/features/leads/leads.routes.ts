import { Routes } from '@angular/router';

export const LEADS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/leads-list/leads-list.component').then(
        (m) => m.LeadsListComponent
      ),
    title: 'Leads / Prospects — BO Crédit',
  },
];
