const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// O token só prova QUEM é a pessoa. Papel (role) e existência da conta vêm
// do banco a cada requisição: um usuário apagado ou rebaixado perde o acesso
// na hora, sem esperar o token expirar.
async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }

  const token = authHeader.slice('Bearer '.length);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
  if (!Number.isInteger(payload.id)) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }

  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [payload.id]
    );
    if (!result.rows[0]) {
      return res.status(401).json({ error: 'Usuário não encontrado' });
    }
    req.user = result.rows[0]; // { id, name, email, role, created_at }
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao validar a sessão' });
  }
}

// Middleware para verificar se é admin
function adminMiddleware(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso restrito a administradores' });
  }
  next();
}

module.exports = { authMiddleware, adminMiddleware };
