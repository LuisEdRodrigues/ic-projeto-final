export const VALOR_MAXIMO = 100_000_000;

const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function paraCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$\s*/, '');
  const partes = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpo);
  if (!partes) return null;

  const reais = Number(partes[1].replaceAll('.', ''));
  const centavos = Number((partes[2] ?? '').padEnd(2, '0'));
  const total = reais * 100 + centavos;
  return total > 0 && total <= VALOR_MAXIMO ? total : null;
}

export function formatar(centavos: number): string {
  return formato.format(centavos / 100);
}
