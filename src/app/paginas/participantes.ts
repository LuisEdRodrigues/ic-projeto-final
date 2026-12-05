import { Component, inject, signal } from '@angular/core';
import { GrupoStore } from '../grupo.store';

@Component({
  selector: 'app-participantes',
  template: `
    <h2>Participantes</h2>

    <form (submit)="adicionar($event, nome)">
      <label for="nome">Nome</label>
      <div class="linha">
        <input #nome id="nome" maxlength="40" autocomplete="off" placeholder="Ex.: Ana" />
        <button type="submit">Adicionar</button>
      </div>
      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }
    </form>

    <ul class="lista">
      @for (p of store.participantes(); track p.id) {
        <li>
          <span>{{ p.nome }}</span>
          <button
            type="button"
            class="remover"
            [disabled]="store.temDespesa(p.id)"
            [attr.aria-label]="'Remover ' + p.nome"
            [title]="store.temDespesa(p.id) ? 'Tem despesas lançadas' : 'Remover'"
            (click)="store.removerParticipante(p.id)"
          >
            ×
          </button>
        </li>
      } @empty {
        <li class="vazio">Adicione quem vai dividir as contas.</li>
      }
    </ul>
  `,
})
export class Participantes {
  protected readonly store = inject(GrupoStore);
  protected readonly erro = signal<string | null>(null);

  protected adicionar(evento: Event, campo: HTMLInputElement): void {
    evento.preventDefault();
    const erro = this.store.adicionarParticipante(campo.value);
    this.erro.set(erro);
    if (!erro) campo.value = '';
    campo.focus();
  }
}
