// Monta o app Express (middlewares, rotas e tratamento de erros) sem abrir
// a porta. O index.js liga o servidor; os testes usam o app direto, com o
// supertest.
require('./config/env');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const pool = require('./config/db');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const categoryRoutes = require('./routes/categories');

const app = express();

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

module.exports = app;
