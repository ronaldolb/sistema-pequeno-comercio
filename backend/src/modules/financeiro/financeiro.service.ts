import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conta, TipoConta } from './conta.entity';
import { MovimentoCaixa } from './movimento-caixa.entity';
import { Venda } from '../vendas/venda.entity';
import { CreateContaDto } from './dto/create-conta.dto';
import { CreateMovimentoCaixaDto } from './dto/movimento-caixa.dto';
import { paraParametroData } from '../../config/db-tipos';
import { resumirFechamento, ResumoFechamento, somarEntradasESaidas } from './regras-caixa';

@Injectable()
export class FinanceiroService {
  constructor(
    @InjectRepository(Conta)
    private readonly contasRepo: Repository<Conta>,
    @InjectRepository(MovimentoCaixa)
    private readonly movimentosRepo: Repository<MovimentoCaixa>,
  ) {}

  // --- Contas a pagar / receber -------------------------------------------------

  listarContas(tipo?: TipoConta): Promise<Conta[]> {
    return this.contasRepo.find({
      where: tipo ? { tipo } : {},
      order: { vencimento: 'ASC' },
    });
  }

  criarConta(dto: CreateContaDto): Promise<Conta> {
    const conta = this.contasRepo.create({ ...dto, status: 'pendente' });
    return this.contasRepo.save(conta);
  }

  async baixarConta(id: number): Promise<Conta> {
    const conta = await this.contasRepo.findOne({ where: { id } });
    if (!conta) throw new NotFoundException('Conta não encontrada.');
    conta.status = 'pago';
    conta.pago_em = new Date().toISOString().slice(0, 10);
    return this.contasRepo.save(conta);
  }

  /** Marca como atrasadas as contas pendentes cujo vencimento já passou. Chamado a cada listagem. */
  async atualizarContasAtrasadas(): Promise<void> {
    const hoje = new Date().toISOString().slice(0, 10);
    await this.contasRepo
      .createQueryBuilder()
      .update(Conta)
      .set({ status: 'atrasado' })
      .where('status = :pendente', { pendente: 'pendente' })
      .andWhere('vencimento < :hoje', { hoje })
      .execute();
  }

  // --- Caixa ----------------------------------------------------------------------

  listarMovimentosCaixa(inicio?: string, fim?: string): Promise<MovimentoCaixa[]> {
    const qb = this.movimentosRepo.createQueryBuilder('m').orderBy('m.data_hora', 'DESC');
    if (inicio && fim) {
      qb.where('m.data_hora BETWEEN :inicio AND :fim', {
        inicio: paraParametroData(new Date(inicio)),
        fim: paraParametroData(new Date(fim)),
      });
    } else {
      qb.take(200);
    }
    return qb.getMany();
  }

  registrarMovimentoCaixa(dto: CreateMovimentoCaixaDto, usuarioId?: number): Promise<MovimentoCaixa> {
    const movimento = this.movimentosRepo.create({
      ...dto,
      usuario: usuarioId ? ({ id: usuarioId } as any) : null,
    });
    return this.movimentosRepo.save(movimento);
  }

  /** Usado pelo PDV: registra a entrada de caixa referente a uma venda concluída. */
  registrarVendaNoCaixa(venda: Venda, usuarioId?: number): Promise<MovimentoCaixa> {
    const movimento = this.movimentosRepo.create({
      tipo: 'venda',
      valor: venda.valor_total,
      forma_pagamento: venda.forma_pagamento,
      descricao: `Venda #${venda.id}`,
      venda,
      usuario: usuarioId ? ({ id: usuarioId } as any) : null,
    });
    return this.movimentosRepo.save(movimento);
  }

  async resumoCaixaHoje(): Promise<{ entradas: number; saidas: number; saldo: number }> {
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    const movimentos = await this.movimentosRepo
      .createQueryBuilder('m')
      .where('m.data_hora >= :inicio', { inicio: paraParametroData(inicio) })
      .getMany();

    return somarEntradasESaidas(movimentos);
  }
  // --- Fechamento de caixa formal --------------------------------------------------

/**
 * Verifica se já existe uma abertura de caixa hoje sem fechamento correspondente.
 * Retorna o movimento de abertura ou null se o caixa está fechado.
 */
async statusCaixa(): Promise<{ aberto: boolean; abertura?: MovimentoCaixa }> {
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);

  const abertura = await this.movimentosRepo
    .createQueryBuilder('m')
    .where('m.tipo = :tipo', { tipo: 'abertura' })
    .andWhere('m.data_hora >= :inicio', { inicio: paraParametroData(inicio) })
    .orderBy('m.id', 'DESC')
    .getOne();

  if (!abertura) return { aberto: false };

  const fechamento = await this.movimentosRepo
    .createQueryBuilder('m')
    .where('m.tipo = :tipo', { tipo: 'fechamento' })
    // Compara pelo id, não pela hora: abertura e fechamento no mesmo segundo (o SQLite grava
    // só até os segundos) faziam o caixa continuar aparecendo como aberto.
    .andWhere('m.id > :aberturaId', { aberturaId: abertura.id })
    .getOne();

  return { aberto: !fechamento, abertura: fechamento ? undefined : abertura };
}

async abrirCaixa(fundoCaixa: number, observacao: string | undefined, usuarioId?: number): Promise<MovimentoCaixa> {
  const { aberto } = await this.statusCaixa();
  if (aberto) throw new BadRequestException('Já existe um caixa aberto hoje.');

  const movimento = this.movimentosRepo.create({
    tipo: 'abertura',
    valor: fundoCaixa,
    descricao: observacao || `Abertura de caixa — fundo R$ ${fundoCaixa.toFixed(2)}`,
    usuario: usuarioId ? ({ id: usuarioId } as any) : null,
  });
  return this.movimentosRepo.save(movimento);
}

async fecharCaixa(
  observacao: string | undefined,
  usuarioId?: number,
): Promise<{ fechamento: MovimentoCaixa; resumo: ResumoFechamento }> {
  const { aberto, abertura } = await this.statusCaixa();
  if (!aberto || !abertura) throw new BadRequestException('Não há caixa aberto para fechar.');

  // Tudo o que foi lançado depois da abertura (pelo id, pelo mesmo motivo do statusCaixa).
  const movimentos = await this.movimentosRepo
    .createQueryBuilder('m')
    .where('m.id > :aberturaId', { aberturaId: abertura.id })
    .getMany();

  const resumo = resumirFechamento(Number(abertura.valor), movimentos);

  const fechamento = await this.movimentosRepo.save(
    this.movimentosRepo.create({
      tipo: 'fechamento',
      valor: resumo.saldo_final,
      descricao: observacao || `Fechamento de caixa`,
      usuario: usuarioId ? ({ id: usuarioId } as any) : null,
    }),
  );

  return { fechamento, resumo };
}
}
