import { computed, Injectable, signal } from '@angular/core';
import { paraCentavos } from './dominio/dinheiro';
import { acertarContas, calcularSaldos, Grupo } from './dominio/divisao';
import { LIMITES, validarGrupo } from './dominio/validacao';

export const CHAVE_STORAGE = 'racha-conta';

export interface NovaDespesa {
  descricao: string;
  valor: string;
  pagador: string;
  divisao: string[];
}

@Injectable({ providedIn: 'root' })
export class GrupoStore {
  private readonly grupo = signal<Grupo>(carregar());

  readonly participantes = computed(() => this.grupo().participantes);
  readonly despesas = computed(() => this.grupo().despesas);
  readonly saldos = computed(() => calcularSaldos(this.grupo()));
  readonly transferencias = computed(() => acertarContas(this.saldos()));
  readonly total = computed(() => this.despesas().reduce((soma, d) => soma + d.valor, 0));

  nome(id: string): string {
    return this.participantes().find((p) => p.id === id)?.nome ?? '?';
  }

  temDespesa(id: string): boolean {
    return this.despesas().some((d) => d.pagador === id || d.divisao.includes(id));
  }

  adicionarParticipante(nome: string): string | null {
    const limpo = nome.trim();
    if (!limpo || limpo.length > LIMITES.nome) {
      return `O nome precisa ter de 1 a ${LIMITES.nome} caracteres.`;
    }
    if (this.participantes().length >= LIMITES.participantes) {
      return `O grupo pode ter no máximo ${LIMITES.participantes} participantes.`;
    }
    if (this.participantes().some((p) => p.nome.toLowerCase() === limpo.toLowerCase())) {
      return 'Já existe alguém com esse nome.';
    }

    const participante = { id: crypto.randomUUID(), nome: limpo };
    this.atualizar((g) => ({ ...g, participantes: [...g.participantes, participante] }));
    return null;
  }

  removerParticipante(id: string): void {
    if (this.temDespesa(id)) return;
    this.atualizar((g) => ({ ...g, participantes: g.participantes.filter((p) => p.id !== id) }));
  }

  adicionarDespesa(nova: NovaDespesa): string | null {
    const descricao = nova.descricao.trim();
    if (!descricao || descricao.length > LIMITES.descricao) {
      return `A descrição precisa ter de 1 a ${LIMITES.descricao} caracteres.`;
    }
    const valor = paraCentavos(nova.valor);
    if (valor === null) return 'Informe um valor válido, como 25,90.';

    const ids = new Set(this.participantes().map((p) => p.id));
    if (!ids.has(nova.pagador)) return 'Escolha quem pagou.';
    const divisao = [...new Set(nova.divisao)].filter((id) => ids.has(id));
    if (divisao.length === 0) return 'Escolha ao menos uma pessoa para dividir.';
    if (this.despesas().length >= LIMITES.despesas) {
      return `O grupo pode ter no máximo ${LIMITES.despesas} despesas.`;
    }

    const despesa = { id: crypto.randomUUID(), descricao, valor, pagador: nova.pagador, divisao };
    this.atualizar((g) => ({ ...g, despesas: [...g.despesas, despesa] }));
    return null;
  }

  removerDespesa(id: string): void {
    this.atualizar((g) => ({ ...g, despesas: g.despesas.filter((d) => d.id !== id) }));
  }

  private atualizar(mudanca: (grupo: Grupo) => Grupo): void {
    this.grupo.update(mudanca);
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(this.grupo()));
    } catch {
      // Storage pode estar bloqueado (modo privado, cota cheia); o app segue só em memória.
    }
  }
}

function carregar(): Grupo {
  try {
    const salvo = validarGrupo(JSON.parse(localStorage.getItem(CHAVE_STORAGE) ?? 'null'));
    if (salvo) return salvo;
  } catch {
    // JSON corrompido cai no grupo vazio abaixo.
  }
  return { participantes: [], despesas: [] };
}
