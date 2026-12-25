require('./config/env');

// ─── Variáveis obrigatórias: falha já na subida, não no primeiro login ───
const missingEnv = ['JWT_SECRET'].filter((key) => !process.env[key]);
if (!process.env.DATABASE_URL && !process.env.DB_HOST) {
  missingEnv.push('DATABASE_URL (ou DB_HOST)');
}
if (missingEnv.length > 0) {
  console.error(`❌ Variáveis de ambiente faltando: ${missingEnv.join(', ')}`);
  process.exit(1);
}

const pool = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
  pool
    .query('SELECT 1')
    .then(() => console.log('🗄️  Banco de dados conectado'))
    .catch((err) => console.error('❌ Banco de dados indisponível na subida:', err.message));
});

// ─── Encerramento limpo ───────────────────────────────────────
// O Render manda SIGTERM a cada deploy: paramos de aceitar conexões,
// deixamos as requisições em andamento terminarem e fechamos o pool.
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`🛑 ${signal} recebido, encerrando...`);

  // Se algo travar, sai mesmo assim depois de 10 s.
  setTimeout(() => process.exit(1), 10_000).unref();

  server.close(() => {
    pool
      .end()
      .catch((err) => console.error('❌ Erro ao fechar o pool:', err.message))
      .finally(() => process.exit(0));
  });
  server.closeIdleConnections?.();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
