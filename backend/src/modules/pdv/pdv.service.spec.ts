import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { PdvService } from './pdv.service';
import { Produto } from '../produtos/produto.entity';
import { EstoqueService } from '../estoque/estoque.service';
import { FinanceiroService } from '../financeiro/financeiro.service';

/**
 * Testa o PdvService isolado: banco, estoque e financeiro são substituídos por "dublês"
 * (mocks), então o teste roda em milissegundos e não precisa de banco nenhum.
 */
describe('PdvService', () => {
  let service: PdvService;
  const estoque = { movimentar: jest.fn() };
  const financeiro = { statusCaixa: jest.fn(), registrarVendaNoCaixa: jest.fn() };
  const vendaSalva = { id: 7, forma_pagamento: 'PIX', valor_total: 30 };

  // Simula dataSource.transaction(cb): entrega ao callback um "manager" com repositórios falsos.
  const manager = {
    getRepository: jest.fn((entidade) => ({
      create: (dados) => dados,
      save: jest.fn(async (dados) => (entidade.name === 'Venda' ? vendaSalva : dados)),
      findOne: jest.fn(async ({ where }) => ({ id: where.id, nome: 'Café' })),
    })),
  };
  const dataSource = { transaction: jest.fn((cb) => cb(manager)) };

  beforeEach(async () => {
    jest.clearAllMocks();
    const modulo = await Test.createTestingModule({
      providers: [
        PdvService,
        { provide: getRepositoryToken(Produto), useValue: { find: jest.fn() } },
        { provide: DataSource, useValue: dataSource },
        { provide: EstoqueService, useValue: estoque },
        { provide: FinanceiroService, useValue: financeiro },
      ],
    }).compile();
    service = modulo.get(PdvService);
  });

  const dto = {
    forma_pagamento: 'PIX',
    valor_total: 30,
    itens: [
      { produto_id: 1, quantidade: 2, subtotal: 20 },
      { produto_id: 2, peso: 0.5, subtotal: 10 },
    ],
  };

  it('bloqueia a venda quando o caixa está fechado', async () => {
    financeiro.statusCaixa.mockResolvedValue({ aberto: false });

    await expect(service.criarVenda(dto, 1)).rejects.toThrow(BadRequestException);
    expect(dataSource.transaction).not.toHaveBeenCalled();
    expect(estoque.movimentar).not.toHaveBeenCalled();
  });

  it('com caixa aberto, grava a venda, baixa o estoque de cada item e lança no caixa', async () => {
    financeiro.statusCaixa.mockResolvedValue({ aberto: true });

    const venda = await service.criarVenda(dto, 1);

    expect(venda.id).toBe(7);
    expect(estoque.movimentar).toHaveBeenCalledTimes(2);
    expect(estoque.movimentar).toHaveBeenCalledWith(
      expect.objectContaining({ produto_id: 1, tipo: 'saida', quantidade: 2, motivo: 'venda' }),
      1,
    );
    // item vendido por peso: baixa o peso, não a quantidade
    expect(estoque.movimentar).toHaveBeenCalledWith(expect.objectContaining({ produto_id: 2, quantidade: 0.5 }), 1);
    expect(financeiro.registrarVendaNoCaixa).toHaveBeenCalledWith(vendaSalva, 1);
  });
});
