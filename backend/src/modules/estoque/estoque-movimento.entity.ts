import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { decimal, DATA_HORA } from '../../config/db-tipos';
import { Produto } from '../produtos/produto.entity';
import { Usuario } from '../users/usuario.entity';

export type TipoMovimentoEstoque = 'entrada' | 'saida' | 'ajuste';

@Entity('estoque_movimentos')
export class EstoqueMovimento {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Produto, { eager: true })
  produto: Produto;

  @Column({ type: 'varchar' })
  tipo: TipoMovimentoEstoque;

  @Column(decimal(10, 3))
  quantidade: number;

  // ex.: 'compra', 'venda', 'perda', 'ajuste_inventario', 'devolucao'
  @Column()
  motivo: string;

  @ManyToOne(() => Usuario, { nullable: true, eager: true })
  usuario: Usuario | null;

  @Column({ type: 'text', nullable: true })
  observacao: string;

  @Column({ type: DATA_HORA, default: () => 'CURRENT_TIMESTAMP' })
  data_hora: Date;
}
