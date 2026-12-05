import { Grupo } from './divisao';
import { LIMITES, validarGrupo } from './validacao';

function grupoValido(): Grupo {
  return {
    participantes: [
      { id: 'a', nome: 'Ana' },
      { id: 'b', nome: 'Bruno' },
    ],
    despesas: [{ id: 'd1', descricao: 'Pizza', valor: 5000, pagador: 'a', divisao: ['a', 'b'] }],
  };
}

interface Mutavel {
  participantes: Record<string, unknown>[];
  despesas: Record<string, unknown>[];
  [campo: string]: unknown;
}

function com(mudanca: (g: Mutavel) => void): unknown {
  const grupo = structuredClone(grupoValido()) as unknown as Mutavel;
  mudanca(grupo);
  return grupo;
}

describe('validarGrupo', () => {
  it('aceita um grupo válido', () => {
    expect(validarGrupo(grupoValido())).toEqual(grupoValido());
  });

  it('aceita um grupo vazio', () => {
    expect(validarGrupo({ participantes: [], despesas: [] })).toEqual({
      participantes: [],
      despesas: [],
    });
  });

  it('descarta campos desconhecidos', () => {
    const dados = com((g) => {
      g['extra'] = 1;
      g.participantes[0]['admin'] = true;
      g.despesas[0]['html'] = '<img src=x onerror=alert(1)>';
    });
    expect(validarGrupo(dados)).toEqual(grupoValido());
  });

  it('não deixa __proto__ vindo de JSON chegar ao resultado', () => {
    const dados = JSON.parse(
      '{"participantes":[{"id":"a","nome":"Ana","__proto__":{"poluido":true}}],"despesas":[]}',
    );
    const grupo = validarGrupo(dados);
    expect(grupo?.participantes[0]).toEqual({ id: 'a', nome: 'Ana' });
    expect(({} as Record<string, unknown>)['poluido']).toBeUndefined();
  });

  it('remove espaços das pontas de nomes e descrições', () => {
    const dados = com((g) => {
      g.participantes[0]['nome'] = '  Ana ';
      g.despesas[0]['descricao'] = ' Pizza ';
    });
    expect(validarGrupo(dados)).toEqual(grupoValido());
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['texto', 'grupo'],
    ['lista', []],
    ['sem participantes', { despesas: [] }],
    ['sem despesas', { participantes: [] }],
    ['participante não objeto', com((g) => ((g.participantes as unknown[])[0] = 'Ana'))],
    ['nome vazio', com((g) => (g.participantes[0]['nome'] = '   '))],
    ['nome longo', com((g) => (g.participantes[0]['nome'] = 'x'.repeat(LIMITES.nome + 1)))],
    ['nome não texto', com((g) => (g.participantes[0]['nome'] = 42))],
    ['id longo', com((g) => (g.participantes[0]['id'] = 'x'.repeat(LIMITES.id + 1)))],
    ['id repetido', com((g) => (g.participantes[1]['id'] = 'a'))],
    ['despesa não objeto', com((g) => ((g.despesas as unknown[])[0] = null))],
    ['descrição vazia', com((g) => (g.despesas[0]['descricao'] = ''))],
    ['valor texto', com((g) => (g.despesas[0]['valor'] = '5000'))],
    ['valor fracionado', com((g) => (g.despesas[0]['valor'] = 50.5))],
    ['valor zero', com((g) => (g.despesas[0]['valor'] = 0))],
    ['valor acima do máximo', com((g) => (g.despesas[0]['valor'] = 100_000_001))],
    ['pagador inexistente', com((g) => (g.despesas[0]['pagador'] = 'x'))],
    ['divisão vazia', com((g) => (g.despesas[0]['divisao'] = []))],
    ['divisão não lista', com((g) => (g.despesas[0]['divisao'] = 'a'))],
    ['divisão repetida', com((g) => (g.despesas[0]['divisao'] = ['a', 'a']))],
    ['divisão com inexistente', com((g) => (g.despesas[0]['divisao'] = ['a', 'x']))],
    ['id de despesa repetido', com((g) => g.despesas.push({ ...g.despesas[0] }))],
    [
      'participantes demais',
      com((g) => {
        g.despesas = [];
        g.participantes = Array.from({ length: LIMITES.participantes + 1 }, (_, i) => ({
          id: `p${i}`,
          nome: `P${i}`,
        }));
      }),
    ],
    [
      'despesas demais',
      com((g) => {
        g.despesas = Array.from({ length: LIMITES.despesas + 1 }, (_, i) => ({
          ...g.despesas[0],
          id: `d${i}`,
        }));
      }),
    ],
  ])('rejeita %s', (_, dados) => {
    expect(validarGrupo(dados)).toBeNull();
  });
});
