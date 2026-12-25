// Roda uma vez antes de todos os testes: deixa o banco de testes com o schema
// atual (aplica as migrations pendentes).
import { createRequire } from 'node:module';

// O código do server é CommonJS: carregado com require, ele fica numa
// instância só, a mesma que os testes usam.
const require = createRequire(import.meta.url);

export default async function setup() {
  const { configureTestEnv } = require('./env.js');
  const { host, database } = configureTestEnv();

  const { runMigrations } = require('../src/config/migrate.js');
  const quiet = { debug() {}, info() {}, warn: console.warn, error: console.error };
  const applied = await runMigrations({ log: quiet });

  console.log(
    `🧪 Banco de testes: ${host}/${database} (${applied.length} migration(s) aplicada(s) agora)`,
  );
}
