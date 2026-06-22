import { Routes } from '@angular/router';

export const SIMULATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/simulations-list/simulations-list.component').then(
        (m) => m.SimulationsListComponent
      ),
    title: 'Suivi des simulations — BO Crédit',
  },
];
