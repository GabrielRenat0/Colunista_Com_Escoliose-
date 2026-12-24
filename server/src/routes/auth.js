const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const { register, login, me } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

// ── Limite de tentativas por IP ───────────────────────────────
// O IP vem de req.ip, que depende do 'trust proxy' (ver TRUST_PROXY no index.js).
function limitReached(req, res, next, options) {
  console.warn(`⚠️  Limite de tentativas atingido: ${req.method} ${req.originalUrl} ip=${req.ip}`);
  res.status(options.statusCode).json(options.message);
}

// Login: só as tentativas que falham contam (quem acerta a senha não é bloqueado).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Tente de novo em 15 minutos.' },
  handler: limitReached,
});

// Cadastro: conta todas as requisições, para frear criação de contas em massa.
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Muitos cadastros a partir desta rede. Tente de novo em 1 hora.' },
  handler: limitReached,
});

// POST /api/auth/register
router.post('/register', registerLimiter, register);

// POST /api/auth/login
router.post('/login', loginLimiter, login);

// GET /api/auth/me  (rota protegida)
router.get('/me', authMiddleware, me);

// POST /api/auth/logout  (no JWT stateless, o logout é client-side)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logout realizado. Remova o token no cliente.' });
});

module.exports = router;
