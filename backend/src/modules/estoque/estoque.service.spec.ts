import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EstoqueService } from './estoque.service';
import { EstoqueMovimento } from './estoque-movimento.entity';
import { Produto } from '../produtos/produto.entity';

describe('EstoqueService.movimentar', () => {
  let service: EstoqueService;
  let produto: Partial<Produto>;
  const produtosRepo = { findOne: jest.fn(), save: jest.fn() };
  const movimentosRepo = { create: jest.fn((d) => d), save: jest.fn(async (d) => ({ id: 1, ...d })) };

  beforeEach(async () => {
    jest.clearAllMocks();
    produto = { id: 1, nome: 'Arroz 5kg', estoque_atual: 10 };
    produtosRepo.findOne.mockImplementation(async () => produto);

    const modulo = await Test.createTestingModule({
      providers: [
        EstoqueService,
        { provide: getRepositoryToken(Produto), useValue: produtosRepo },
        { provide: getRepositoryToken(EstoqueMovimento), useValue: movimentosRepo },
      ],
    }).compile();
    service = modulo.get(EstoqueService);
  });

  it('atualiza o saldo do produto e grava o histórico', async () => {
    await service.movimentar({ produto_id: 1, tipo: 'saida', quantidade: 3, motivo: 'venda' }, 5);

    expect(produtosRepo.save).toHaveBeenCalledWith(expect.objectContaining({ estoque_atual: 7 }));
    expect(movimentosRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'saida', quantidade: 3, usuario: { id: 5 } }),
    );
  });

  it('devolve erro 400 e não grava nada quando falta estoque', async () => {
    await expect(
      service.movimentar({ produto_id: 1, tipo: 'saida', quantidade: 99, motivo: 'venda' }),
    ).rejects.toThrow(BadRequestException);
    expect(produtosRepo.save).not.toHaveBeenCalled();
    expect(movimentosRepo.save).not.toHaveBeenCalled();
  });

  it('devolve erro 400 quando o produto não existe', async () => {
    produtosRepo.findOne.mockResolvedValue(null);
    await expect(
      service.movimentar({ produto_id: 999, tipo: 'entrada', quantidade: 1, motivo: 'compra' }),
    ).rejects.toThrow('Produto não encontrado.');
  });
});
