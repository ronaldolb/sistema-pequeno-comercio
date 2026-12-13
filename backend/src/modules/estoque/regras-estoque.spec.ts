import { calcularNovoEstoque, EstoqueInsuficienteError } from './regras-estoque';

describe('calcularNovoEstoque', () => {
  it('entrada soma ao saldo atual', () => {
    expect(calcularNovoEstoque(10, 'entrada', 5)).toBe(15);
  });

  it('saída subtrai do saldo atual', () => {
    expect(calcularNovoEstoque(10, 'saida', 4)).toBe(6);
  });

  it('saída que zera o estoque é permitida', () => {
    expect(calcularNovoEstoque(3, 'saida', 3)).toBe(0);
  });

  it('saída maior que o saldo é bloqueada com o nome do produto na mensagem', () => {
    expect(() => calcularNovoEstoque(2, 'saida', 5, 'Queijo')).toThrow(EstoqueInsuficienteError);
    expect(() => calcularNovoEstoque(2, 'saida', 5, 'Queijo')).toThrow('Estoque insuficiente para "Queijo" (disponível: 2).');
  });

  it('ajuste substitui o saldo pela contagem informada', () => {
    expect(calcularNovoEstoque(42, 'ajuste', 7)).toBe(7);
  });

  it('não acumula erro de ponto flutuante em produtos vendidos por peso', () => {
    // 0.1 + 0.2 em JavaScript dá 0.30000000000000004
    expect(calcularNovoEstoque(0.1, 'entrada', 0.2)).toBe(0.3);
    expect(calcularNovoEstoque(1.3, 'saida', 0.35)).toBe(0.95);
  });

  it('recusa quantidade negativa ou inválida', () => {
    expect(() => calcularNovoEstoque(10, 'entrada', -1)).toThrow(RangeError);
    expect(() => calcularNovoEstoque(10, 'entrada', NaN)).toThrow(RangeError);
  });
});
