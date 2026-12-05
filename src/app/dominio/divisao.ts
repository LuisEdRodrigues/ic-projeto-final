export interface Participante {
  id: string;
  nome: string;
}

export interface Despesa {
  id: string;
  descricao: string;
  valor: number;
  pagador: string;
  divisao: string[];
}

export interface Grupo {
  participantes: Participante[];
  despesas: Despesa[];
}

export interface Transferencia {
  de: string;
  para: string;
  valor: number;
}

export type Saldos = Record<string, number>;

// Sobra da divisão vai 1 centavo para cada um dos primeiros, para a soma fechar exata.
export function dividir(valor: number, pessoas: number): number[] {
  if (!Number.isInteger(valor) || valor <= 0) throw new RangeError('valor inválido');
  if (!Number.isInteger(pessoas) || pessoas <= 0) throw new RangeError('número de pessoas inválido');

  const base = Math.floor(valor / pessoas);
  const resto = valor % pessoas;
  return Array.from({ length: pessoas }, (_, i) => base + (i < resto ? 1 : 0));
}

export function calcularSaldos({ participantes, despesas }: Grupo): Saldos {
  const saldos: Saldos = Object.fromEntries(participantes.map((p) => [p.id, 0]));
  const ordem = participantes.map((p) => p.id);

  for (const despesa of despesas) {
    const envolvidos = ordem.filter((id) => despesa.divisao.includes(id));
    if (!(despesa.pagador in saldos) || envolvidos.length !== despesa.divisao.length) {
      throw new Error(`despesa ${despesa.id} cita participante inexistente`);
    }

    saldos[despesa.pagador] += despesa.valor;
    dividir(despesa.valor, envolvidos.length).forEach((parte, i) => {
      saldos[envolvidos[i]] -= parte;
    });
  }
  return saldos;
}

// Guloso: casa sempre o maior devedor com o maior credor; gera no máximo n-1 transferências.
export function acertarContas(saldos: Saldos): Transferencia[] {
  const ordenar = (lista: [string, number][]) =>
    lista.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const credores = ordenar(Object.entries(saldos).filter(([, v]) => v > 0));
  const devedores = ordenar(
    Object.entries(saldos)
      .filter(([, v]) => v < 0)
      .map(([id, v]) => [id, -v]),
  );

  const transferencias: Transferencia[] = [];
  while (credores.length && devedores.length) {
    const [credor, aReceber] = credores[0];
    const [devedor, aPagar] = devedores[0];
    const valor = Math.min(aReceber, aPagar);
    transferencias.push({ de: devedor, para: credor, valor });

    credores.shift();
    devedores.shift();
    if (aReceber > valor) credores.push([credor, aReceber - valor]);
    if (aPagar > valor) devedores.push([devedor, aPagar - valor]);
    ordenar(credores);
    ordenar(devedores);
  }
  return transferencias;
}
