const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { nameError, emailError, passwordError } = require('../utils/validation');

// E-mail sem espaços e em minúsculas: "Fulano@X.com" e "fulano@x.com" são a mesma conta.
function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

// ── POST /api/auth/register ───────────────────────────────────
async function register(req, res) {
  // Sem corpo JSON, o Express 5 deixa req.body undefined (o 4 dava {}).
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const { password } = body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
  }
  const invalid = nameError(name) || emailError(email) || passwordError(password);
  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  try {
    const existing = await pool.query('SELECT id FROM users WHERE lower(email) = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'E-mail já cadastrado' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, role',
      [name, email, hashedPassword],
    );

    const user = result.rows[0];
    const token = generateToken(user);

    res.status(201).json({ user, token });
  } catch (err) {
    // Dois cadastros simultâneos com o mesmo e-mail: o segundo cai na constraint UNIQUE.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'E-mail já cadastrado' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro ao registrar usuário' });
  }
}

// ── POST /api/auth/login ──────────────────────────────────────
async function login(req, res) {
  const body = req.body ?? {};
  const email = normalizeEmail(body.email);
  const { password } = body;

  if (!email || !password || typeof password !== 'string') {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
  }

  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE lower(email) = $1 ORDER BY id LIMIT 1',
      [email],
    );
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = generateToken(user);
    const { password: _, ...userWithoutPassword } = user;

    res.json({ user: userWithoutPassword, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao fazer login' });
  }
}

// ── GET /api/auth/me ──────────────────────────────────────────
// O authMiddleware já carregou o usuário atual do banco.
function me(req, res) {
  res.json(req.user);
}

// ── Helper ────────────────────────────────────────────────────
function generateToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

module.exports = { register, login, me };
