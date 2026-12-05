import { Routes } from '@angular/router';
import { Acerto } from './paginas/acerto';
import { Despesas } from './paginas/despesas';
import { Participantes } from './paginas/participantes';

export const routes: Routes = [
  { path: 'participantes', component: Participantes, title: 'Participantes · Racha Conta' },
  { path: 'despesas', component: Despesas, title: 'Despesas · Racha Conta' },
  { path: 'acerto', component: Acerto, title: 'Acerto · Racha Conta' },
  { path: '**', redirectTo: 'participantes' },
];
