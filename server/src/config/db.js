require('./env');
const { Pool } = require('pg');
const { connectionConfig } = require('./dbConfig');

const poolConfig = connectionConfig();

// Sem isso, uma conexão que não responde fica pendurada por minutos.
poolConfig.connectionTimeoutMillis = 10_000;

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('❌ Erro no PostgreSQL:', err.message);
});

module.exports = pool;
