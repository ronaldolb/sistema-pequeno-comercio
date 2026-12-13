import { MovimentoParaCalculo, resumirFechamento, somarEntradasESaidas } from './regras-caixa';

const dia: MovimentoParaCalculo[] = [
  { tipo: 'abertura', valor: 100 },
  { tipo: 'venda', valor: 19.8, forma_pagamento: 'DINHEIRO' },
  { tipo: 'venda', valor: '45.50', forma_pagamento: 'CARTAO' }, // Postgres devolve decimal como texto
  { tipo: 'venda', valor: 12.1, forma_pagamento: 'PIX' },
  { tipo: 'sangria', valor: 50 },
  { tipo: 'suprimento', valor: 20 },
];

describe('resumirFechamento', () => {
  const resumo = resumirFechamento(100, dia.slice(1));

  it('soma as vendas por forma de pagamento', () => {
    expect(resumo.total_dinheiro).toBe(19.8);
    expect(resumo.total_cartao).toBe(45.5);
    expect(resumo.total_pix).toBe(12.1);
    expect(resumo.total_vendas).toBe(77.4);
  });

  it('saldo final = fundo + vendas + suprimentos - sangrias', () => {
    expect(resumo.saldo_final).toBe(100 + 77.4 + 20 - 50);
  });

  it('arredonda para centavos', () => {
    const r = resumirFechamento(0, [
      { tipo: 'venda', valor: 0.1, forma_pagamento: 'PIX' },
      { tipo: 'venda', valor: 0.2, forma_pagamento: 'PIX' },
    ]);
    expect(r.total_pix).toBe(0.3);
  });

  it('caixa sem movimento fecha com o próprio fundo', () => {
    expect(resumirFechamento(150, []).saldo_final).toBe(150);
  });
});

describe('somarEntradasESaidas', () => {
  it('conta abertura, vendas e suprimentos como entrada e sangria como saída', () => {
    expect(somarEntradasESaidas(dia)).toEqual({ entradas: 197.4, saidas: 50, saldo: 147.4 });
  });

  it('o registro de fechamento não conta como saída de dinheiro', () => {
    const comFechamento = [...dia, { tipo: 'fechamento' as const, valor: 147.4 }];
    expect(somarEntradasESaidas(comFechamento).saidas).toBe(50);
  });
});
