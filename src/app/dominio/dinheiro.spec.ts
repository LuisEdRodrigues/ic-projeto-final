import { formatar, paraCentavos, VALOR_MAXIMO } from './dinheiro';

describe('paraCentavos', () => {
  it.each([
    ['10', 1000],
    ['10,5', 1050],
    ['10,05', 1005],
    ['0,01', 1],
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['  R$ 7,90 ', 790],
    ['R$7', 700],
    ['1.000.000', VALOR_MAXIMO],
  ])('converte "%s" para %i', (texto, esperado) => {
    expect(paraCentavos(texto)).toBe(esperado);
  });

  it.each([
    '',
    'abc',
    '0',
    '0,00',
    '-5',
    '10,999',
    '10.5',
    '1.23,00',
    '1e3',
    '1.000.000,01',
    '<script>',
  ])('rejeita "%s"', (texto) => {
    expect(paraCentavos(texto)).toBeNull();
  });
});

describe('formatar', () => {
  it('formata centavos em reais', () => {
    expect(formatar(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56');
  });

  it('mantém o sinal de valores negativos', () => {
    expect(formatar(-50).replace(/\s/g, ' ')).toBe('-R$ 0,50');
  });
});
