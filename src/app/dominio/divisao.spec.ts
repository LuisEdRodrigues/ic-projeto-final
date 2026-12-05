import { acertarContas, calcularSaldos, Despesa, dividir, Grupo, Saldos } from './divisao';

const participantes = [
  { id: 'a', nome: 'Ana' },
  { id: 'b', nome: 'Bruno' },
  { id: 'c', nome: 'Carla' },
];

function despesa(valor: number, pagador: string, divisao = ['a', 'b', 'c']): Despesa {
  return { id: `d-${valor}-${pagador}`, descricao: 'teste', valor, pagador, divisao };
}

function soma(saldos: Saldos): number {
  return Object.values(saldos).reduce((t, v) => t + v, 0);
}

describe('dividir', () => {
  it('divide igualmente quando não há sobra', () => {
    expect(dividir(900, 3)).toEqual([300, 300, 300]);
  });

  it('distribui a sobra um centavo por pessoa a partir da primeira', () => {
    expect(dividir(1000, 3)).toEqual([334, 333, 333]);
    expect(dividir(1001, 3)).toEqual([334, 334, 333]);
  });

  it('dá zero para quem fica sem centavo quando o valor é menor que o grupo', () => {
    expect(dividir(2, 3)).toEqual([1, 1, 0]);
  });

  it.each([
    [0, 3],
    [-100, 3],
    [10.5, 3],
    [Number.NaN, 3],
    [100, 0],
    [100, -1],
    [100, 1.5],
  ])('rejeita dividir(%s, %s)', (valor, pessoas) => {
    expect(() => dividir(valor, pessoas)).toThrow(RangeError);
  });
});

describe('calcularSaldos', () => {
  it('começa com todos zerados', () => {
    expect(calcularSaldos({ participantes, despesas: [] })).toEqual({ a: 0, b: 0, c: 0 });
  });

  it('credita quem pagou e debita a parte de cada um', () => {
    const saldos = calcularSaldos({ participantes, despesas: [despesa(900, 'a')] });
    expect(saldos).toEqual({ a: 600, b: -300, c: -300 });
  });

  it('só divide entre os envolvidos na despesa', () => {
    const saldos = calcularSaldos({ participantes, despesas: [despesa(500, 'a', ['b', 'c'])] });
    expect(saldos).toEqual({ a: 500, b: -250, c: -250 });
  });

  it('dá a sobra pela ordem da lista de participantes, não da despesa', () => {
    const saldos = calcularSaldos({ participantes, despesas: [despesa(100, 'b', ['c', 'a', 'b'])] });
    expect(saldos).toEqual({ a: -34, b: 67, c: -33 });
  });

  it('mantém a soma dos saldos em zero com sobras acumuladas', () => {
    const grupo: Grupo = {
      participantes,
      despesas: [despesa(1000, 'a'), despesa(1, 'b'), despesa(777, 'c', ['a', 'c'])],
    };
    expect(soma(calcularSaldos(grupo))).toBe(0);
  });

  it('rejeita pagador inexistente', () => {
    expect(() => calcularSaldos({ participantes, despesas: [despesa(100, 'x')] })).toThrow();
  });

  it('rejeita participante inexistente na divisão', () => {
    const grupo = { participantes, despesas: [despesa(100, 'a', ['a', 'x'])] };
    expect(() => calcularSaldos(grupo)).toThrow();
  });

  it('rejeita participante repetido na divisão', () => {
    const grupo = { participantes, despesas: [despesa(100, 'a', ['b', 'b'])] };
    expect(() => calcularSaldos(grupo)).toThrow();
  });
});

describe('acertarContas', () => {
  it('não gera transferências quando todos estão quites', () => {
    expect(acertarContas({ a: 0, b: 0 })).toEqual([]);
  });

  it('faz cada devedor pagar quem tem a receber', () => {
    expect(acertarContas({ a: 600, b: -300, c: -300 })).toEqual([
      { de: 'b', para: 'a', valor: 300 },
      { de: 'c', para: 'a', valor: 300 },
    ]);
  });

  it('quita tudo com no máximo n-1 transferências', () => {
    const saldos = { a: 1000, b: 250, c: -400, d: -600, e: -250 };
    const transferencias = acertarContas(saldos);

    expect(transferencias.length).toBeLessThanOrEqual(4);
    const final = { ...saldos };
    for (const t of transferencias) {
      expect(t.valor).toBeGreaterThan(0);
      final[t.de as keyof typeof final] += t.valor;
      final[t.para as keyof typeof final] -= t.valor;
    }
    expect(Object.values(final).every((v) => v === 0)).toBe(true);
  });

  it('é determinístico com saldos empatados', () => {
    const saldos = { b: 100, a: 100, d: -100, c: -100 };
    expect(acertarContas(saldos)).toEqual([
      { de: 'c', para: 'a', valor: 100 },
      { de: 'd', para: 'b', valor: 100 },
    ]);
  });

  it('acerta um grupo completo de ponta a ponta', () => {
    const grupo: Grupo = {
      participantes,
      despesas: [despesa(1000, 'a'), despesa(300, 'b', ['b', 'c'])],
    };
    expect(acertarContas(calcularSaldos(grupo))).toEqual([
      { de: 'c', para: 'a', valor: 483 },
      { de: 'b', para: 'a', valor: 183 },
    ]);
  });
});
