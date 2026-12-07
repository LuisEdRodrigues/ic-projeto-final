import { expect, Page, test } from '@playwright/test';

async function cadastrar(page: Page, ...nomes: string[]): Promise<void> {
  await page.goto('/participantes');
  const campo = page.getByLabel('Nome');
  for (const nome of nomes) {
    await campo.fill(nome);
    await campo.press('Enter');
  }
}

async function lancar(
  page: Page,
  descricao: string,
  valor: string,
  pagador: string,
  fora: string[] = [],
): Promise<void> {
  await page.getByLabel('Descrição').fill(descricao);
  await page.getByLabel('Valor (R$)').fill(valor);
  await page.getByLabel('Quem pagou').selectOption({ label: pagador });
  for (const nome of fora) await page.getByRole('checkbox', { name: nome }).uncheck();
  await page.getByRole('button', { name: 'Adicionar despesa' }).click();
}

let erros: string[];

test.beforeEach(({ page }) => {
  erros = [];
  page.on('pageerror', (erro) => erros.push(erro.message));
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') erros.push(mensagem.text());
  });
});

// Violação de CSP aparece como erro no console.
test.afterEach(() => expect(erros).toEqual([]));

test('divide as despesas de um grupo do início ao fim', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/participantes$/);

  await cadastrar(page, 'Ana', 'Bruno', 'Carla');
  await expect(page.getByRole('listitem')).toHaveCount(3);

  await page.getByRole('link', { name: 'Despesas' }).click();
  await lancar(page, 'Mercado', '100,00', 'Ana');
  await lancar(page, 'Uber', '30', 'Bruno', ['Ana']);
  await expect(page.getByText('Bruno pagou · dividido entre 2')).toBeVisible();

  await page.getByRole('link', { name: 'Acerto' }).click();
  await expect(page.getByText(/Total gasto: R\$\s130,00/)).toBeVisible();
  await expect(page.locator('.transferencia')).toHaveText([
    /Carla paga Ana\s*R\$\s48,33/,
    /Bruno paga Ana\s*R\$\s18,33/,
  ]);
  await expect(page.getByText(/recebe R\$\s66,66/)).toBeVisible();

  await page.reload();
  await expect(page.locator('.transferencia')).toHaveCount(2);

  await page.getByRole('link', { name: 'Participantes' }).click();
  await expect(page.getByRole('button', { name: 'Remover Ana' })).toBeDisabled();
});

test('mostra erros de validação sem perder o que foi digitado', async ({ page }) => {
  await cadastrar(page, 'Ana', 'ana');
  await expect(page.getByRole('alert')).toHaveText('Já existe alguém com esse nome.');

  await page.getByRole('link', { name: 'Despesas' }).click();
  await lancar(page, 'Mercado', '10,999', 'Ana');
  await expect(page.getByRole('alert')).toContainText('valor válido');
  await expect(page.getByLabel('Descrição')).toHaveValue('Mercado');
});

test('não executa HTML digitado pelo usuário', async ({ page }) => {
  const dialogos: string[] = [];
  page.on('dialog', (dialogo) => {
    dialogos.push(dialogo.message());
    void dialogo.dismiss();
  });

  const ataque = '<img src=x onerror=alert(1)>';
  await cadastrar(page, ataque);

  await expect(page.getByText(ataque)).toBeVisible();
  await expect(page.locator('main img')).toHaveCount(0);
  expect(dialogos).toEqual([]);
});

test('abre rotas diretamente e redireciona as desconhecidas', async ({ page }) => {
  await page.goto('/acerto');
  await expect(page.getByRole('heading', { name: 'Acerto de contas' })).toBeVisible();

  await page.goto('/nao-existe');
  await expect(page).toHaveURL(/\/participantes$/);
});
