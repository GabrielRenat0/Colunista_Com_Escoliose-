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

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middlewares ─────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// ─── Rotas ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// ─── Health check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Colunista com Escoliose API rodando!' });
});

// ─── 404 handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// ─── Error handler ────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

app.listen(PORT, () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
});
