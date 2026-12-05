import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatar } from '../dominio/dinheiro';
import { GrupoStore } from '../grupo.store';

@Component({
  selector: 'app-acerto',
  imports: [RouterLink],
  template: `
    <h2>Acerto de contas</h2>

    @if (store.despesas().length === 0) {
      <p class="vazio">Lance as <a routerLink="/despesas">despesas</a> para ver quem paga quem.</p>
    } @else {
      <p class="total">
        Total gasto: <strong>{{ formatar(store.total()) }}</strong>
      </p>

      <h3>Quem paga quem</h3>
      <ul class="lista">
        @for (t of store.transferencias(); track $index) {
          <li class="transferencia">
            <span>
              <strong>{{ store.nome(t.de) }}</strong> paga <strong>{{ store.nome(t.para) }}</strong>
            </span>
            <span class="valor">{{ formatar(t.valor) }}</span>
          </li>
        } @empty {
          <li class="vazio">Ninguém deve nada. Tudo certo!</li>
        }
      </ul>

      <h3>Saldos</h3>
      <ul class="lista">
        @for (p of store.participantes(); track p.id) {
          @let saldo = store.saldos()[p.id];
          <li>
            <span>{{ p.nome }}</span>
            <span class="valor" [class.positivo]="saldo > 0" [class.negativo]="saldo < 0">
              {{ saldo > 0 ? 'recebe' : saldo < 0 ? 'deve' : 'quite' }}
              {{ saldo === 0 ? '' : formatar(abs(saldo)) }}
            </span>
          </li>
        }
      </ul>
    }
  `,
})
export class Acerto {
  protected readonly store = inject(GrupoStore);
  protected readonly formatar = formatar;
  protected readonly abs = Math.abs;
}
