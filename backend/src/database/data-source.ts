import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseConfig } from '../config/database.config';

/**
 * DataSource usado pela CLI do TypeORM (npm run migration:*).
 * A CLI não sobe o Nest, então precisa de um arquivo que exporte a conexão diretamente.
 */
export default new DataSource({ ...databaseConfig, migrationsRun: false } as any);
