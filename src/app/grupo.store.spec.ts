import { LIMITES } from './dominio/validacao';
import { CHAVE_STORAGE, GrupoStore } from './grupo.store';

function comParticipantes(...nomes: string[]): GrupoStore {
  const store = new GrupoStore();
  nomes.forEach((nome) => store.adicionarParticipante(nome));
  return store;
}

function ids(store: GrupoStore): string[] {
  return store.participantes().map((p) => p.id);
}

describe('GrupoStore', () => {
  beforeEach(() => localStorage.clear());

  describe('participantes', () => {
    it('adiciona com o nome sem espaços nas pontas', () => {
      const store = new GrupoStore();
      expect(store.adicionarParticipante('  Ana  ')).toBeNull();
      expect(store.participantes().map((p) => p.nome)).toEqual(['Ana']);
    });

    it.each(['', '   ', 'x'.repeat(LIMITES.nome + 1)])('rejeita nome inválido "%s"', (nome) => {
      const store = new GrupoStore();
      expect(store.adicionarParticipante(nome)).toContain('nome');
      expect(store.participantes()).toEqual([]);
    });

    it('rejeita nome repetido sem diferenciar maiúsculas', () => {
      const store = comParticipantes('Ana');
      expect(store.adicionarParticipante('ANA')).toContain('Já existe');
    });

    it('limita o tamanho do grupo', () => {
      const nomes = Array.from({ length: LIMITES.participantes }, (_, i) => `P${i}`);
      const store = comParticipantes(...nomes);
      expect(store.adicionarParticipante('Mais um')).toContain('no máximo');
    });

    it('remove quem não tem despesa', () => {
      const store = comParticipantes('Ana', 'Bruno');
      store.removerParticipante(ids(store)[1]);
      expect(store.participantes().map((p) => p.nome)).toEqual(['Ana']);
    });

    it('não remove quem participa de alguma despesa', () => {
      const store = comParticipantes('Ana', 'Bruno', 'Carla');
      const [a, b, c] = ids(store);
      store.adicionarDespesa({ descricao: 'Pizza', valor: '30', pagador: a, divisao: [b] });

      store.removerParticipante(a);
      store.removerParticipante(b);
      store.removerParticipante(c);
      expect(ids(store)).toEqual([a, b]);
    });
  });

  describe('despesas', () => {
    it('adiciona e recalcula saldos e transferências', () => {
      const store = comParticipantes('Ana', 'Bruno');
      const [a, b] = ids(store);

      const erro = store.adicionarDespesa({
        descricao: ' Mercado ',
        valor: '100,00',
        pagador: a,
        divisao: [a, b],
      });

      expect(erro).toBeNull();
      expect(store.despesas()[0]).toMatchObject({ descricao: 'Mercado', valor: 10000 });
      expect(store.total()).toBe(10000);
      expect(store.saldos()).toEqual({ [a]: 5000, [b]: -5000 });
      expect(store.transferencias()).toEqual([{ de: b, para: a, valor: 5000 }]);
    });

    it('ignora repetidos e desconhecidos na divisão', () => {
      const store = comParticipantes('Ana', 'Bruno');
      const [a, b] = ids(store);
      store.adicionarDespesa({ descricao: 'Bar', valor: '10', pagador: a, divisao: [b, b, 'x'] });
      expect(store.despesas()[0].divisao).toEqual([b]);
    });

    it.each([
      [{ descricao: ' ' }, 'descrição'],
      [{ descricao: 'x'.repeat(LIMITES.descricao + 1) }, 'descrição'],
      [{ valor: 'dez' }, 'valor'],
      [{ valor: '0' }, 'valor'],
      [{ pagador: 'x' }, 'quem pagou'],
      [{ divisao: [] }, 'dividir'],
      [{ divisao: ['x'] }, 'dividir'],
    ])('rejeita %o', (mudanca, mensagem) => {
      const store = comParticipantes('Ana');
      const [a] = ids(store);
      const erro = store.adicionarDespesa({
        descricao: 'Pizza',
        valor: '10',
        pagador: a,
        divisao: [a],
        ...mudanca,
      });
      expect(erro).toContain(mensagem);
      expect(store.despesas()).toEqual([]);
    });

    it('remove despesa', () => {
      const store = comParticipantes('Ana');
      const [a] = ids(store);
      store.adicionarDespesa({ descricao: 'Pizza', valor: '10', pagador: a, divisao: [a] });
      store.removerDespesa(store.despesas()[0].id);
      expect(store.despesas()).toEqual([]);
    });

    it('mostra "?" para participante desconhecido', () => {
      expect(new GrupoStore().nome('x')).toBe('?');
    });
  });

  describe('persistência', () => {
    it('salva e recarrega o grupo', () => {
      const store = comParticipantes('Ana', 'Bruno');
      const [a, b] = ids(store);
      store.adicionarDespesa({ descricao: 'Pizza', valor: '10', pagador: a, divisao: [a, b] });

      const recarregado = new GrupoStore();
      expect(recarregado.participantes()).toEqual(store.participantes());
      expect(recarregado.despesas()).toEqual(store.despesas());
    });

    it.each([
      ['JSON corrompido', '{oops'],
      ['formato inválido', '{"participantes":"Ana","despesas":[]}'],
      ['despesa incoerente', '{"participantes":[],"despesas":[{"id":"d","pagador":"x"}]}'],
    ])('começa vazio com %s salvo', (_, salvo) => {
      localStorage.setItem(CHAVE_STORAGE, salvo);
      const store = new GrupoStore();
      expect(store.participantes()).toEqual([]);
      expect(store.despesas()).toEqual([]);
    });

    it('continua funcionando se o storage recusar gravar', () => {
      const gravar = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('cheio', 'QuotaExceededError');
      });
      const store = new GrupoStore();
      expect(store.adicionarParticipante('Ana')).toBeNull();
      expect(store.participantes()).toHaveLength(1);
      gravar.mockRestore();
    });
  });
});
