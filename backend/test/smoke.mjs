// Teste de fumaça da API: percorre o fluxo principal de uma loja contra a API rodando de verdade.
// Uso: node test/smoke.mjs [http://localhost:3000/api]
// Precisa do seed aplicado (usuário dono@meucomercio.com / admin123 e os 2 produtos de exemplo).

const BASE = process.argv[2] || process.env.API_URL || 'http://localhost:3000/api';
let token = '';

async function chamar(metodo, rota, corpo) {
  const resp = await fetch(BASE + rota, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await resp.text();
  const dados = texto ? JSON.parse(texto) : null;
  return { status: resp.status, dados };
}

function confere(condicao, mensagem) {
  if (!condicao) {
    console.error('✗ ' + mensagem);
    process.exit(1);
  }
  console.log('✓ ' + mensagem);
}

const login = await chamar('POST', '/auth/login', { email: 'dono@meucomercio.com', senha: 'admin123' });
token = login.dados?.access_token || login.dados?.token;
confere(login.status < 300 && token, 'login do dono devolve um token');

const { dados: produtos } = await chamar('GET', '/pdv/produtos');
const produto = produtos.find((p) => p.unidade === 'un');
confere(typeof produto.preco === 'number', `preço vem como número (${produto.preco}), não como texto`);
const estoqueAntes = produto.estoque_atual;

let status = (await chamar('GET', '/financeiro/caixa/status')).dados;
if (status.aberto) await chamar('POST', '/financeiro/caixa/fechar', {});

const bloqueada = await chamar('POST', '/pdv/venda', {
  forma_pagamento: 'PIX', valor_total: produto.preco, itens: [{ produto_id: produto.id, quantidade: 1, subtotal: produto.preco }],
});
confere(bloqueada.status === 400, 'venda com caixa fechado é bloqueada');

const abertura = await chamar('POST', '/financeiro/caixa/abrir', { fundo_caixa: 100 });
confere(abertura.status < 300, 'caixa abre com fundo de R$ 100');

const venda = await chamar('POST', '/pdv/venda', {
  forma_pagamento: 'DINHEIRO', valor_total: produto.preco * 2,
  itens: [{ produto_id: produto.id, quantidade: 2, subtotal: produto.preco * 2 }],
});
confere(venda.status < 300 && venda.dados.id, `venda #${venda.dados?.id} registrada`);

const depois = (await chamar('GET', '/pdv/produtos')).dados.find((p) => p.id === produto.id);
confere(depois.estoque_atual === estoqueAntes - 2, `estoque baixou de ${estoqueAntes} para ${depois.estoque_atual}`);

await chamar('POST', '/financeiro/caixa/movimentos', { tipo: 'sangria', valor: 10, descricao: 'troco' });

const fechamento = await chamar('POST', '/financeiro/caixa/fechar', {});
const esperado = Math.round((100 + produto.preco * 2 - 10) * 100) / 100;
confere(fechamento.status < 300, 'caixa fecha');
confere(fechamento.dados.resumo.saldo_final === esperado, `saldo final ${fechamento.dados.resumo.saldo_final} = 100 + vendas - sangria (${esperado})`);

status = (await chamar('GET', '/financeiro/caixa/status')).dados;
confere(status.aberto === false, 'depois do fechamento o caixa aparece fechado');

console.log('\nFluxo completo OK.');
