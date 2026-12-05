import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GrupoStore } from '../grupo.store';
import { Acerto } from './acerto';
import { Despesas } from './despesas';
import { Participantes } from './participantes';

async function montar<T>(componente: Type<T>): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(componente);
  await fixture.whenStable();
  return fixture;
}

function texto(fixture: ComponentFixture<unknown>): string {
  return (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';
}

function el<T extends Element>(fixture: ComponentFixture<unknown>, seletor: string): T {
  const achado = (fixture.nativeElement as HTMLElement).querySelector<T>(seletor);
  if (!achado) throw new Error(`não achou ${seletor}`);
  return achado;
}

function digitar(fixture: ComponentFixture<unknown>, seletor: string, valor: string): void {
  el<HTMLInputElement>(fixture, seletor).value = valor;
}

async function enviar(fixture: ComponentFixture<unknown>): Promise<void> {
  el<HTMLButtonElement>(fixture, 'button[type=submit]').click();
  await fixture.whenStable();
}

function store(): GrupoStore {
  return TestBed.inject(GrupoStore);
}

describe('páginas', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  describe('Participantes', () => {
    it('adiciona pelo formulário e limpa o campo', async () => {
      const fixture = await montar(Participantes);
      digitar(fixture, '#nome', 'Ana');
      await enviar(fixture);

      expect(texto(fixture)).toContain('Ana');
      expect(el<HTMLInputElement>(fixture, '#nome').value).toBe('');
    });

    it('mostra o erro de validação', async () => {
      const fixture = await montar(Participantes);
      await enviar(fixture);
      expect(el(fixture, '[role=alert]').textContent).toContain('nome');
    });

    it('exibe nomes como texto, sem interpretar HTML', async () => {
      const fixture = await montar(Participantes);
      digitar(fixture, '#nome', '<img src=x onerror=alert(1)>');
      await enviar(fixture);

      expect(fixture.nativeElement.querySelector('img')).toBeNull();
      expect(texto(fixture)).toContain('<img src=x onerror=alert(1)>');
    });

    it('desabilita remover para quem tem despesa', async () => {
      const fixture = await montar(Participantes);
      store().adicionarParticipante('Ana');
      const [a] = store().participantes();
      store().adicionarDespesa({ descricao: 'Pizza', valor: '10', pagador: a.id, divisao: [a.id] });
      await fixture.whenStable();

      expect(el<HTMLButtonElement>(fixture, '.remover').disabled).toBe(true);
    });

    it('remove pelo botão', async () => {
      const fixture = await montar(Participantes);
      store().adicionarParticipante('Ana');
      await fixture.whenStable();

      el<HTMLButtonElement>(fixture, '.remover').click();
      await fixture.whenStable();
      expect(texto(fixture)).toContain('Adicione quem vai dividir');
    });
  });

  describe('Despesas', () => {
    it('pede participantes antes', async () => {
      const fixture = await montar(Despesas);
      expect(texto(fixture)).toContain('Cadastre os participantes primeiro');
    });

    it('adiciona dividindo entre todos por padrão', async () => {
      store().adicionarParticipante('Ana');
      store().adicionarParticipante('Bruno');
      const fixture = await montar(Despesas);

      digitar(fixture, '#descricao', 'Mercado');
      digitar(fixture, '#valor', '50,00');
      await enviar(fixture);

      expect(store().despesas()[0]).toMatchObject({ descricao: 'Mercado', valor: 5000 });
      expect(store().despesas()[0].divisao).toHaveLength(2);
      expect(texto(fixture)).toContain('Ana pagou · dividido entre 2');
      expect(el<HTMLInputElement>(fixture, '#descricao').value).toBe('');
    });

    it('mostra o erro e mantém o que foi digitado', async () => {
      store().adicionarParticipante('Ana');
      const fixture = await montar(Despesas);

      digitar(fixture, '#descricao', 'Mercado');
      digitar(fixture, '#valor', 'abc');
      await enviar(fixture);

      expect(el(fixture, '[role=alert]').textContent).toContain('valor');
      expect(el<HTMLInputElement>(fixture, '#descricao').value).toBe('Mercado');
    });

    it('remove pelo botão', async () => {
      store().adicionarParticipante('Ana');
      const [a] = store().participantes();
      store().adicionarDespesa({ descricao: 'Pizza', valor: '10', pagador: a.id, divisao: [a.id] });
      const fixture = await montar(Despesas);

      el<HTMLButtonElement>(fixture, '.remover').click();
      await fixture.whenStable();
      expect(texto(fixture)).toContain('Nenhuma despesa lançada');
    });
  });

  describe('Acerto', () => {
    it('pede despesas antes', async () => {
      const fixture = await montar(Acerto);
      expect(texto(fixture)).toContain('Lance as despesas');
    });

    it('mostra total, transferências e saldos', async () => {
      store().adicionarParticipante('Ana');
      store().adicionarParticipante('Bruno');
      store().adicionarParticipante('Carla');
      const [a, b] = store().participantes().map((p) => p.id);
      store().adicionarDespesa({ descricao: 'Pizza', valor: '90', pagador: a, divisao: [a, b] });
      const fixture = await montar(Acerto);
      const conteudo = texto(fixture);

      expect(conteudo).toContain('Total gasto: R$ 90,00');
      const transferencia = el(fixture, '.transferencia');
      expect(transferencia.firstElementChild?.textContent?.trim()).toBe('Bruno paga Ana');
      expect(transferencia.querySelector('.valor')?.textContent).toBe('R$ 45,00');
      expect(conteudo).toContain('Ana recebe R$ 45,00');
      expect(conteudo).toContain('Bruno deve R$ 45,00');
      expect(conteudo).toContain('Carla quite');
    });

    it('avisa quando ninguém deve nada', async () => {
      store().adicionarParticipante('Ana');
      const [a] = store().participantes();
      store().adicionarDespesa({ descricao: 'Pizza', valor: '10', pagador: a.id, divisao: [a.id] });
      const fixture = await montar(Acerto);
      expect(texto(fixture)).toContain('Ninguém deve nada');
    });
  });
});
