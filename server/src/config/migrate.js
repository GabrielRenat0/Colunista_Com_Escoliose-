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

async function migrate() {
  const direction = process.argv[2] === 'down' ? 'down' : 'up';
  const config = connectionConfig({ direct: true });
  console.log(`🗄️  Banco: ${describeTarget(config)}`);

  // O node-pg-migrate só é publicado como módulo ES, daí o import().
  const { runner } = await import('node-pg-migrate');

  const client = new Client(config);
  await client.connect();
  try {
    const migrations = await runner({
      dbClient: client,
      dir: MIGRATIONS_DIR,
      migrationsTable: 'pgmigrations',
      direction,
      count: direction === 'down' ? 1 : Infinity,
      singleTransaction: true, // se uma falhar, nenhuma fica aplicada pela metade
      checkOrder: true,
      logger,
    });

    if (migrations.length === 0) {
      console.log('✅ Nada a fazer: o banco já está em dia.');
    } else {
      const verb = direction === 'up' ? 'aplicada(s)' : 'desfeita(s)';
      console.log(`✅ ${migrations.length} migration(s) ${verb}.`);
    }
  } finally {
    await client.end();
  }
}

migrate().catch((err) => {
  console.error('❌ Erro nas migrations:', err.message);
  process.exit(1);
});
