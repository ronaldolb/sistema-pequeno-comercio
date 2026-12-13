import { TipoMovimentoEstoque } from './estoque-movimento.entity';

export class EstoqueInsuficienteError extends Error {
  constructor(
    readonly produto: string,
    readonly disponivel: number,
  ) {
    super(`Estoque insuficiente para "${produto}" (disponível: ${disponivel}).`);
  }
}

/** Arredonda para 3 casas (mesma escala da coluna), evitando 0.30000000000000004 kg. */
const tresCasas = (valor: number) => Math.round(valor * 1000) / 1000;

/**
 * Calcula o novo saldo de um produto depois de uma movimentação.
 * - entrada: soma
 * - saida:   subtrai, e não deixa o estoque ficar negativo
 * - ajuste:  a quantidade informada passa a ser o novo saldo (contagem de inventário)
 */
export function calcularNovoEstoque(
  atual: number,
  tipo: TipoMovimentoEstoque,
  quantidade: number,
  nomeProduto = 'produto',
): number {
  if (!Number.isFinite(quantidade) || quantidade < 0) {
    throw new RangeError('A quantidade precisa ser um número maior ou igual a zero.');
  }

  if (tipo === 'entrada') return tresCasas(atual + quantidade);

  if (tipo === 'saida') {
    const novo = tresCasas(atual - quantidade);
    if (novo < 0) throw new EstoqueInsuficienteError(nomeProduto, atual);
    return novo;
  }

  return tresCasas(quantidade);
}
