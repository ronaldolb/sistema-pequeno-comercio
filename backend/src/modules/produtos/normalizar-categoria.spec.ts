import { normalizarCategoria } from './produtos.service';

describe('normalizarCategoria', () => {
  it.each([
    ['frios', 'Frios'],
    ['FRIOS', 'Frios'],
    ['  Frios  ', 'Frios'],
    ['produtos   de  limpeza', 'Produtos de limpeza'],
    ['ÁGUA', 'Água'],
  ])('"%s" vira "%s"', (entrada, esperado) => {
    expect(normalizarCategoria(entrada)).toBe(esperado);
  });

  it('categoria vazia vira "Sem categoria"', () => {
    expect(normalizarCategoria('')).toBe('Sem categoria');
    expect(normalizarCategoria('   ')).toBe('Sem categoria');
    expect(normalizarCategoria(null)).toBe('Sem categoria');
  });
});
