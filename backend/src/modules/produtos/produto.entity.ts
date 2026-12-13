import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { decimal } from '../../config/db-tipos';

@Entity('produtos')
export class Produto {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nome: string;

  @Column()
  categoria: string;

  @Column()
  unidade: string;

  @Column(decimal(10, 2))
  preco: number;

  @Column({ nullable: true })
  foto: string;

  @Column(decimal(10, 3, { default: 0 }))
  estoque_atual: number;

  @Column(decimal(10, 3, { default: 0 }))
  estoque_minimo: number;

  @Column({ nullable: true })
  codigo_interno: string;

  @Column({ default: true })
  ativo: boolean;

  @Column({ type: 'text', nullable: true })
  observacoes: string;

  @Column({ type: 'date', nullable: true })
  data_validade: string | null;

  @Column({ type: 'int', default: 30 })
  dias_alerta_vencimento: number;
}