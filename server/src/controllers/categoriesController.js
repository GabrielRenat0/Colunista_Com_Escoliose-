const pool = require('../config/db');

// ── GET /api/categories ───────────────────────────────────────
async function getCategories(req, res) {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, slug FROM categories ORDER BY position, name',
    );
    // A lista muda pouco: o navegador pode reaproveitar a resposta por 5 minutos.
    res.set('Cache-Control', 'public, max-age=300');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao buscar categorias' });
  }
}

module.exports = { getCategories };
