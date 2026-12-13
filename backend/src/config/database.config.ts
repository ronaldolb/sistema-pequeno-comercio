import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { DB_TYPE } from './db-tipos';
import { Usuario } from '../modules/users/usuario.entity';
import { Produto } from '../modules/produtos/produto.entity';
import { EstoqueMovimento } from '../modules/estoque/estoque-movimento.entity';
import { Venda } from '../modules/vendas/venda.entity';
import { VendaItem } from '../modules/vendas/venda-item.entity';
import { Conta } from '../modules/financeiro/conta.entity';
import { MovimentoCaixa } from '../modules/financeiro/movimento-caixa.entity';

export const entidades = [Usuario, Produto, EstoqueMovimento, Venda, VendaItem, Conta, MovimentoCaixa];

/**
 * Configuração única do banco, usada pela API (app.module), pelo seed e pela CLI de migrations.
 *
 * - SQLite: `synchronize` cria/ajusta as tabelas sozinho. Simples para uma instalação local.
 * - Postgres: o esquema é controlado por migrations versionadas (src/database/migrations),
 *   aplicadas automaticamente quando a API sobe (`migrationsRun`).
 */
function montarConfig(): DataSourceOptions {
  if (DB_TYPE === 'postgres') {
    return {
      type: 'postgres',
      url: process.env.DATABASE_URL,
      host: process.env.DATABASE_URL ? undefined : process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      username: process.env.DB_USER || 'comercio',
      password: process.env.DB_PASSWORD || 'comercio',
      database: process.env.DB_NAME || 'comercio',
      entities: entidades,
      migrations: [join(__dirname, '..', 'database', 'migrations', '*.{ts,js}')],
      migrationsRun: true,
      synchronize: false,
    };
  }

  return {
    type: 'better-sqlite3',
    database: process.env.DATABASE_FILE || 'pequeno_comercio.db',
    entities: entidades,
    synchronize: true,
  };
}

export const databaseConfig: DataSourceOptions = montarConfig();
