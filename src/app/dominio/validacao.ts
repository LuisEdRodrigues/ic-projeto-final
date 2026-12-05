import { VALOR_MAXIMO } from './dinheiro';
import { Despesa, Grupo, Participante } from './divisao';

export const LIMITES = { participantes: 50, despesas: 500, nome: 40, descricao: 60, id: 64 };

type Bruto = Record<string, unknown>;

// Dados vindos de fora (localStorage, link) não são confiáveis: só passam campos conhecidos e coerentes.
export function validarGrupo(dados: unknown): Grupo | null {
  if (!ehObjeto(dados)) return null;
  const { participantes: brutosP, despesas: brutosD } = dados;
  if (!Array.isArray(brutosP) || brutosP.length > LIMITES.participantes) return null;
  if (!Array.isArray(brutosD) || brutosD.length > LIMITES.despesas) return null;

  const participantes: Participante[] = [];
  for (const bruto of brutosP) {
    if (!ehObjeto(bruto)) return null;
    const { id, nome } = bruto;
    if (!ehTexto(id, LIMITES.id) || !ehTexto(nome, LIMITES.nome)) return null;
    participantes.push({ id, nome: nome.trim() });
  }
  const ids = new Set(participantes.map((p) => p.id));
  if (ids.size !== participantes.length) return null;

  const despesas: Despesa[] = [];
  for (const bruto of brutosD) {
    if (!ehObjeto(bruto)) return null;
    const { id, descricao, valor, pagador, divisao } = bruto;
    if (!ehTexto(id, LIMITES.id) || !ehTexto(descricao, LIMITES.descricao)) return null;
    if (typeof valor !== 'number' || !Number.isInteger(valor)) return null;
    if (valor <= 0 || valor > VALOR_MAXIMO) return null;
    if (typeof pagador !== 'string' || !ids.has(pagador)) return null;
    if (!Array.isArray(divisao) || divisao.length === 0) return null;
    if (new Set(divisao).size !== divisao.length) return null;
    if (!divisao.every((p): p is string => typeof p === 'string' && ids.has(p))) return null;
    despesas.push({ id, descricao: descricao.trim(), valor, pagador, divisao: [...divisao] });
  }
  if (new Set(despesas.map((d) => d.id)).size !== despesas.length) return null;

  return { participantes, despesas };
}

function ehObjeto(valor: unknown): valor is Bruto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function ehTexto(valor: unknown, maximo: number): valor is string {
  return typeof valor === 'string' && valor.trim().length > 0 && valor.length <= maximo;
}
