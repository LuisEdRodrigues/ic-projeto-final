import { expect, test } from '@playwright/test';

test('envia os cabeçalhos de segurança', async ({ page }) => {
  const resposta = await page.goto('/');
  const cabecalhos = resposta?.headers() ?? {};

  expect(cabecalhos['content-security-policy']).toContain("script-src 'self'");
  expect(cabecalhos['x-content-type-options']).toBe('nosniff');
  expect(cabecalhos['referrer-policy']).toBe('no-referrer');
});

test('a CSP bloqueia HTML e script injetados', async ({ page }) => {
  await page.goto('/');

  const injetarHtml = page.evaluate(() => {
    document.body.innerHTML = '<img src=x onerror=alert(1)>';
  });
  await expect(injetarHtml).rejects.toThrow('TrustedHTML');

  const injetarScript = page.evaluate(() => {
    document.createElement('script').src = 'https://example.com/malicioso.js';
  });
  await expect(injetarScript).rejects.toThrow('TrustedScriptURL');
});
