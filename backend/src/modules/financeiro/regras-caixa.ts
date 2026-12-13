import { TipoMovimentoCaixa } from './movimento-caixa.entity';

/**
 * Regras de cálculo do caixa, separadas do service para poderem ser testadas sem banco.
 * Recebem só o que precisam de cada movimento (tipo, valor e forma de pagamento).
 */
export interface MovimentoParaCalculo {
  tipo: TipoMovimentoCaixa;
  valor: number | string;
  forma_pagamento?: string | null;
}

export interface ResumoFechamento {
  fundo_caixa: number;
  total_vendas: number;
  total_dinheiro: number;
  total_cartao: number;
  total_pix: number;
  total_sangrias: number;
  total_suprimentos: number;
  saldo_final: number;
}

/** Arredonda para centavos, evitando resultados como 0.30000000000000004. */
export const centavos = (valor: number) => Math.round(valor * 100) / 100;

const TIPOS_ENTRADA: TipoMovimentoCaixa[] = ['venda', 'abertura', 'suprimento'];
const TIPOS_SAIDA: TipoMovimentoCaixa[] = ['sangria'];

/**
 * Entradas e saídas do dia, para o card de resumo do Financeiro.
 * Abertura e fechamento não são dinheiro saindo: o fechamento só registra o saldo final,
 * por isso não entra como saída (contar ele dobraria o valor do caixa nas saídas).
 */
export function somarEntradasESaidas(movimentos: MovimentoParaCalculo[]) {
  let entradas = 0;
  let saidas = 0;
  for (const m of movimentos) {
    const valor = Number(m.valor);
    if (TIPOS_ENTRADA.includes(m.tipo)) entradas += valor;
    else if (TIPOS_SAIDA.includes(m.tipo)) saidas += valor;
  }
  return { entradas: centavos(entradas), saidas: centavos(saidas), saldo: centavos(entradas - saidas) };
}

/** Resumo do fechamento: total por forma de pagamento e saldo que deve estar na gaveta. */
export function resumirFechamento(fundoCaixa: number, movimentos: MovimentoParaCalculo[]): ResumoFechamento {
  const r = {
    total_vendas: 0,
    total_dinheiro: 0,
    total_cartao: 0,
    total_pix: 0,
    total_sangrias: 0,
    total_suprimentos: 0,
  };

  for (const m of movimentos) {
    const valor = Number(m.valor);
    if (m.tipo === 'venda') {
      r.total_vendas += valor;
      if (m.forma_pagamento === 'DINHEIRO') r.total_dinheiro += valor;
      else if (m.forma_pagamento === 'CARTAO') r.total_cartao += valor;
      else if (m.forma_pagamento === 'PIX') r.total_pix += valor;
    } else if (m.tipo === 'sangria') {
      r.total_sangrias += valor;
    } else if (m.tipo === 'suprimento') {
      r.total_suprimentos += valor;
    }
  }

  const saldo_final = fundoCaixa + r.total_vendas + r.total_suprimentos - r.total_sangrias;

  return {
    fundo_caixa: centavos(fundoCaixa),
    total_vendas: centavos(r.total_vendas),
    total_dinheiro: centavos(r.total_dinheiro),
    total_cartao: centavos(r.total_cartao),
    total_pix: centavos(r.total_pix),
    total_sangrias: centavos(r.total_sangrias),
    total_suprimentos: centavos(r.total_suprimentos),
    saldo_final: centavos(saldo_final),
  };
}
