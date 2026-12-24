require('./env');
const { Pool } = require('pg');

// O pg trata sslmode=prefer/require/verify-ca como verify-full (verifica o
// certificado) e avisa que isso muda no pg 9. Deixamos verify-full explícito
// para manter a verificação e tirar o aviso dos logs.
function withVerifiedSsl(url) {
  return url.replace(/([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/, '$1sslmode=verify-full');
}

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: withVerifiedSsl(process.env.DATABASE_URL),
      ssl: true, // TLS com verificação do certificado (o Neon tem certificado válido)
    }
  : {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: process.env.DB_SSL === 'true'
        ? { rejectUnauthorized: false }
        : false,
    };

// Sem isso, uma conexão que não responde fica pendurada por minutos.
poolConfig.connectionTimeoutMillis = 10_000;

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('❌ Erro no PostgreSQL:', err.message);
});

module.exports = pool;
