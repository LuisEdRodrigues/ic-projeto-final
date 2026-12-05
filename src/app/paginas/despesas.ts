import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatar } from '../dominio/dinheiro';
import { GrupoStore } from '../grupo.store';

@Component({
  selector: 'app-despesas',
  imports: [RouterLink],
  template: `
    <h2>Despesas</h2>

    @if (store.participantes().length === 0) {
      <p class="vazio">Cadastre os <a routerLink="/participantes">participantes</a> primeiro.</p>
    } @else {
      <form (submit)="adicionar($event)">
        <label for="descricao">Descrição</label>
        <input id="descricao" name="descricao" maxlength="60" autocomplete="off" placeholder="Ex.: Mercado" />

        <label for="valor">Valor (R$)</label>
        <input id="valor" name="valor" inputmode="decimal" autocomplete="off" placeholder="0,00" />

        <label for="pagador">Quem pagou</label>
        <select id="pagador" name="pagador">
          @for (p of store.participantes(); track p.id) {
            <option [value]="p.id">{{ p.nome }}</option>
          }
        </select>

        <fieldset>
          <legend>Dividir entre</legend>
          @for (p of store.participantes(); track p.id) {
            <label class="opcao">
              <input type="checkbox" name="divisao" [value]="p.id" checked />
              {{ p.nome }}
            </label>
          }
        </fieldset>

        <button type="submit">Adicionar despesa</button>
        @if (erro()) {
          <p class="erro" role="alert">{{ erro() }}</p>
        }
      </form>

      <ul class="lista">
        @for (d of store.despesas(); track d.id) {
          <li>
            <div>
              <strong>{{ d.descricao }}</strong>
              <small>{{ store.nome(d.pagador) }} pagou · dividido entre {{ d.divisao.length }}</small>
            </div>
            <span class="valor">{{ formatar(d.valor) }}</span>
            <button
              type="button"
              class="remover"
              [attr.aria-label]="'Remover ' + d.descricao"
              (click)="store.removerDespesa(d.id)"
            >
              ×
            </button>
          </li>
        } @empty {
          <li class="vazio">Nenhuma despesa lançada.</li>
        }
      </ul>
    }
  `,
})
export class Despesas {
  protected readonly store = inject(GrupoStore);
  protected readonly erro = signal<string | null>(null);
  protected readonly formatar = formatar;

  protected adicionar(evento: Event): void {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    const dados = new FormData(form);
    const erro = this.store.adicionarDespesa({
      descricao: String(dados.get('descricao') ?? ''),
      valor: String(dados.get('valor') ?? ''),
      pagador: String(dados.get('pagador') ?? ''),
      divisao: dados.getAll('divisao').map(String),
    });
    this.erro.set(erro);
    if (!erro) form.reset();
  }
}
