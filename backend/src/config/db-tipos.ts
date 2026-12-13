import 'dotenv/config';
import { ColumnOptions, ValueTransformer } from 'typeorm';

/**
 * O sistema roda em dois bancos:
 *  - SQLite (padrão): um arquivo só, sem instalar nada. Bom para o computador da loja.
 *  - PostgreSQL (DB_TYPE=postgres): banco de verdade, usado no Docker e no CI.
 *
 * Os decorators das entidades são avaliados quando o arquivo é importado, por isso o
 * `dotenv/config` é carregado aqui em cima: o DB_TYPE do .env precisa estar disponível antes.
 */
export const DB_TYPE: 'sqlite' | 'postgres' = process.env.DB_TYPE === 'postgres' ? 'postgres' : 'sqlite';
export const isPostgres = DB_TYPE === 'postgres';

/**
 * Tipo de coluna para data e hora.
 * - Postgres: `timestamptz` guarda o instante com fuso, então não importa o fuso do servidor.
 * - SQLite: `datetime` (texto 'YYYY-MM-DD HH:MM:SS' em UTC).
 */
export const DATA_HORA = isPostgres ? 'timestamptz' : 'datetime';

/**
 * O driver do Postgres devolve colunas `decimal` como texto ("9.90") para não perder precisão.
 * Este transformer converte de volta para número, assim o resto do código (e o frontend)
 * recebe sempre `number`, igual acontece com o SQLite.
 */
export const decimalParaNumero: ValueTransformer = {
  to: (valor?: number | null) => valor,
  from: (valor?: string | number | null) => (valor === null || valor === undefined ? valor : Number(valor)),
};

/** Atalho para colunas decimais: `@Column(decimal(10, 2))`. */
export function decimal(precision: number, scale: number, extra: ColumnOptions = {}): ColumnOptions {
  return { type: 'decimal', precision, scale, transformer: decimalParaNumero, ...extra };
}

/**
 * Formata uma data para comparar com colunas de data/hora dentro de query builders.
 * - SQLite guarda como texto 'YYYY-MM-DD HH:MM:SS' (UTC, sem 'T' nem 'Z'). Comparar com
 *   toISOString() falharia em silêncio, porque ' ' vem antes de 'T' na tabela ASCII.
 * - Postgres compara timestamptz com Date direto.
 */
export function paraParametroData(data: Date): Date | string {
  return isPostgres ? data : data.toISOString().slice(0, 19).replace('T', ' ');
}
