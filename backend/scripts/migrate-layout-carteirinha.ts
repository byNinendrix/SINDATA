import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { closeSqlPool, getSqlPool } from '../src/database/sqlserver';

async function executar() {
  const migracao = await readFile(resolve(process.cwd(), 'sql/20261222_layout_carteirinha.sql'), 'utf8');
  const pool = await getSqlPool();
  await pool.request().query(migracao);
  console.log('Migração de layout de carteirinha concluída.');
}

executar().catch(() => {
  console.error('Não foi possível aplicar a migração de layout de carteirinha.');
  process.exitCode = 1;
}).finally(() => closeSqlPool());
