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

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const pool = require('./config/db');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const categoryRoutes = require('./routes/categories');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Proxy ───────────────────────────────────────────────────
// No Render a requisição passa por proxies antes de chegar aqui. O número de
// proxies confiáveis decide qual IP vira req.ip, que é a chave do limite de
// tentativas. Um número errado faz todo mundo dividir o mesmo limite.
// TRUST_PROXY aceita um número (padrão 1) ou uma lista de endereços do Express.
function parseTrustProxy(value) {
  if (value === undefined || value === '') return 1;
  if (/^\d+$/.test(value)) return Number(value);
  if (value === 'false') return false;
  return value;
}
app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));

// ─── Middlewares ─────────────────────────────────────────────
// CLIENT_URL aceita várias origens separadas por vírgula.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(helmet()); // cabeçalhos de segurança; também remove o X-Powered-By
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

// ─── Rotas ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/categories', categoryRoutes);

// ─── Saúde ───────────────────────────────────────────────────
// /api/ping só diz que o processo está de pé, sem tocar no banco
// (bom para pings de keep-alive). /api/health confere também o banco.
app.get('/api/ping', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok', message: 'Colunista com Escoliose API rodando!' });
  } catch (err) {
    console.error('❌ Health check: banco indisponível:', err.message);
    res.status(503).json({ status: 'error', db: 'indisponível' });
  }
});

// ─── Diagnóstico opcional (DEBUG_IP=true) ────────────────────
// Mostra como o Express enxerga o IP de quem chama. Serve para conferir o
// TRUST_PROXY em produção; desligue depois (remova a variável).
if (process.env.DEBUG_IP === 'true') {
  app.get('/api/debug/ip', (req, res) => {
    res.json({
      ip: req.ip,
      ips: req.ips,
      xForwardedFor: req.get('x-forwarded-for') || null,
      cfConnectingIp: req.get('cf-connecting-ip') || null,
      trustProxy: app.get('trust proxy'),
    });
  });
}

// ─── 404 handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// ─── Error handler ────────────────────────────────────────────
// Erros com status 4xx vêm do próprio Express, antes de chegar às rotas:
// corpo que não é JSON válido, grande demais, com charset ou compressão não
// suportados (express.json) ou URL com "%" inválido. A culpa é de quem chamou,
// então respondem com o status certo e uma mensagem nossa (nunca a do erro,
// que pode trazer detalhes internos) e não poluem o log com o stack.
const CLIENT_ERROR_MESSAGES = {
  'entity.parse.failed': 'JSON inválido no corpo da requisição',
  'entity.too.large': 'Corpo da requisição muito grande',
  'charset.unsupported': 'Charset não suportado: envie o corpo em UTF-8',
  'encoding.unsupported': 'Content-Encoding não suportado',
};

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.status || err.statusCode;
  if (status >= 400 && status < 500) {
    return res.status(status).json({
      error: CLIENT_ERROR_MESSAGES[err.type] || 'Requisição inválida',
    });
  }

  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

const server = app.listen(PORT, () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
  pool.query('SELECT 1')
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
    pool.end()
      .catch((err) => console.error('❌ Erro ao fechar o pool:', err.message))
      .finally(() => process.exit(0));
  });
  server.closeIdleConnections?.();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
