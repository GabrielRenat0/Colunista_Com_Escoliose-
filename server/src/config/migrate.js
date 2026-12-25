// Aplica as migrations de server/migrations com o node-pg-migrate.
//   npm run migrate        aplica todas as pendentes, numa transação só
//   npm run migrate:down   desfaz a última aplicada
require('./env');
const path = require('path');
const { Client } = require('pg');
const { connectionConfig, describeTarget } = require('./dbConfig');

const MIGRATIONS_DIR = path.resolve(__dirname, '../../migrations');

// Mostra o andamento sem despejar o SQL de cada migration no terminal.
const logger = {
  debug() {},
  info: (message) => console.log(message),
  warn: (message) => console.warn(message),
  error: (message) => console.error(message),
};

// Aplica (up) as pendentes ou desfaz (down) a última. Devolve as migrations
// que rodaram. Usada pelo "npm run migrate" e pelos testes.
async function runMigrations({
  direction = 'up',
  config = connectionConfig({ direct: true }),
  log = logger,
} = {}) {
  // O node-pg-migrate só é publicado como módulo ES, daí o import().
  const { runner } = await import('node-pg-migrate');

  const client = new Client(config);
  await client.connect();
  try {
    return await runner({
      dbClient: client,
      dir: MIGRATIONS_DIR,
      migrationsTable: 'pgmigrations',
      direction,
      count: direction === 'down' ? 1 : Infinity,
      singleTransaction: true, // se uma falhar, nenhuma fica aplicada pela metade
      checkOrder: true,
      logger: log,
    });
  } finally {
    await client.end();
  }
}

async function main() {
  const direction = process.argv[2] === 'down' ? 'down' : 'up';
  const config = connectionConfig({ direct: true });
  console.log(`🗄️  Banco: ${describeTarget(config)}`);

  const migrations = await runMigrations({ direction, config });
  if (migrations.length === 0) {
    console.log('✅ Nada a fazer: o banco já está em dia.');
  } else {
    const verb = direction === 'up' ? 'aplicada(s)' : 'desfeita(s)';
    console.log(`✅ ${migrations.length} migration(s) ${verb}.`);
  }
}

// Rodando como comando (npm run migrate), e não importado pelos testes.
if (require.main === module) {
  main().catch((err) => {
    console.error('❌ Erro nas migrations:', err.message);
    process.exit(1);
  });
}

module.exports = { runMigrations };
