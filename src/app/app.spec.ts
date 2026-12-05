import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter(routes)] });
  });

  it('mostra o título, a navegação e o anúncio', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;

    expect(pagina.querySelector('h1')?.textContent).toContain('Racha Conta');
    const abas = [...pagina.querySelectorAll('nav a')].map((a) => a.textContent?.trim());
    expect(abas).toEqual(['Participantes', 'Despesas', 'Acerto']);
    expect(pagina.querySelector('[aria-label=Publicidade]')).not.toBeNull();
  });

  it('redireciona rota desconhecida para participantes e marca a aba ativa', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/qualquer-coisa');
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;

    expect(TestBed.inject(Router).url).toBe('/participantes');
    expect(pagina.querySelector('h2')?.textContent).toBe('Participantes');
    expect(pagina.querySelector('[aria-current=page]')?.textContent).toBe('Participantes');
  });
});
