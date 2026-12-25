const pool = require('../config/db');
const { titleError, imageUrlError, categoryError } = require('../utils/validation');

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_INT = 2147483647; // limite da coluna INTEGER do Postgres
const EXCERPT_LENGTH = 300; // a listagem só precisa do começo do texto (o card mostra 160)

// A categoria não existe na tabela categories (violou a chave estrangeira).
function isUnknownCategory(err) {
  return err.code === '23503' && err.constraint === 'posts_category_fkey';
}

// Inteiro positivo dentro do limite do Postgres; null se inválido.
function toPositiveInt(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= MAX_INT ? n : null;
}

// Tira espaços das strings; outros tipos passam como estão.
function clean(value) {
  return typeof value === 'string' ? value.trim() : value;
}

async function countPosts(category) {
  const result = category
    ? await pool.query('SELECT COUNT(*) FROM posts WHERE category = $1', [category])
    : await pool.query('SELECT COUNT(*) FROM posts');
  return Number(result.rows[0].count);
}

// ── GET /api/posts ────────────────────────────────────────────
async function getPosts(req, res) {
  const page = toPositiveInt(req.query.page) || 1;
  const limit = Math.min(toPositiveInt(req.query.limit) || DEFAULT_LIMIT, MAX_LIMIT);
  const offset = (page - 1) * limit;
  const category = typeof req.query.category === 'string' ? req.query.category : null;

  try {
    // Uma ida só ao banco: o total vem junto com as linhas (COUNT(*) OVER()).
    let query = `
      SELECT p.id, p.title, LEFT(p.content, ${EXCERPT_LENGTH}) AS excerpt,
             p.category, p.image_url, p.created_at,
             u.id AS author_id, u.name AS author_name,
             COUNT(*) OVER() AS total_count
      FROM posts p
      JOIN users u ON p.author_id = u.id
    `;
    const params = [];

    if (category) {
      query += ' WHERE p.category = $1';
      params.push(category);
    }

    // O id desempata posts com a mesma data, para a paginação ser estável.
    query += ` ORDER BY p.created_at DESC, p.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const { rows } = await pool.query(query, params);

    // Página além do fim não traz linhas, então o total precisa de uma contagem à parte.
    let total;
    if (rows.length > 0) total = Number(rows[0].total_count);
    else total = page > 1 ? await countPosts(category) : 0;

    res.json({
      posts: rows.map(({ total_count, ...post }) => post),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao buscar posts' });
  }
}

// ── GET /api/posts/:id ────────────────────────────────────────
async function getPostById(req, res) {
  const id = toPositiveInt(req.params.id);
  if (!id) {
    return res.status(404).json({ error: 'Post não encontrado' });
  }

  try {
    const result = await pool.query(
      `
      SELECT p.id, p.title, p.content, p.category, p.image_url, p.created_at, p.updated_at,
             u.id AS author_id, u.name AS author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.id = $1
    `,
      [id],
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Post não encontrado' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao buscar post' });
  }
}

// ── POST /api/posts ───────────────────────────────────────────
async function createPost(req, res) {
  // Sem corpo JSON, o Express 5 deixa req.body undefined (o 4 dava {}).
  const body = req.body ?? {};
  const title = clean(body.title);
  const content = clean(body.content);
  const category = clean(body.category) || 'Geral';
  const image_url = clean(body.image_url) || null;

  if (typeof title !== 'string' || !title || typeof content !== 'string' || !content) {
    return res.status(400).json({ error: 'Título e conteúdo são obrigatórios' });
  }
  const invalid = titleError(title) || categoryError(category) || imageUrlError(image_url);
  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  try {
    const result = await pool.query(
      `
      INSERT INTO posts (title, content, category, image_url, author_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `,
      [title, content, category, image_url, req.user.id],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (isUnknownCategory(err)) {
      return res.status(400).json({ error: 'Categoria inválida' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro ao criar post' });
  }
}

// ── PUT /api/posts/:id ────────────────────────────────────────
// Só altera os campos enviados. image_url vazio ou null remove a imagem.
async function updatePost(req, res) {
  const id = toPositiveInt(req.params.id);
  if (!id) {
    return res.status(404).json({ error: 'Post não encontrado' });
  }
  const body = req.body ?? {};

  try {
    // Verificar se o post existe e pertence ao usuário
    const existing = await pool.query('SELECT * FROM posts WHERE id = $1', [id]);
    const post = existing.rows[0];
    if (!post) {
      return res.status(404).json({ error: 'Post não encontrado' });
    }
    if (post.author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Sem permissão para editar este post' });
    }

    const next = {
      title: body.title !== undefined ? clean(body.title) : post.title,
      content: body.content !== undefined ? clean(body.content) : post.content,
      category: body.category !== undefined ? clean(body.category) : post.category,
      image_url: body.image_url !== undefined ? clean(body.image_url) || null : post.image_url,
    };

    if (
      typeof next.title !== 'string' ||
      !next.title ||
      typeof next.content !== 'string' ||
      !next.content
    ) {
      return res.status(400).json({ error: 'Título e conteúdo não podem ficar vazios' });
    }
    // Só valida o que foi enviado: um post antigo, salvo antes destas regras,
    // continua editável.
    const invalid =
      (body.title !== undefined && titleError(next.title)) ||
      (body.category !== undefined && categoryError(next.category)) ||
      (body.image_url !== undefined && imageUrlError(next.image_url));
    if (invalid) {
      return res.status(400).json({ error: invalid });
    }

    // O updated_at é atualizado pelo trigger posts_set_updated_at.
    const result = await pool.query(
      `
      UPDATE posts
      SET title = $1, content = $2, category = $3, image_url = $4
      WHERE id = $5
      RETURNING *
    `,
      [next.title, next.content, next.category, next.image_url, id],
    );

    res.json(result.rows[0]);
  } catch (err) {
    if (isUnknownCategory(err)) {
      return res.status(400).json({ error: 'Categoria inválida' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro ao atualizar post' });
  }
}

// ── DELETE /api/posts/:id ─────────────────────────────────────
async function deletePost(req, res) {
  const id = toPositiveInt(req.params.id);
  if (!id) {
    return res.status(404).json({ error: 'Post não encontrado' });
  }

  try {
    const existing = await pool.query('SELECT author_id FROM posts WHERE id = $1', [id]);
    if (!existing.rows[0]) {
      return res.status(404).json({ error: 'Post não encontrado' });
    }
    if (existing.rows[0].author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Sem permissão para deletar este post' });
    }

    await pool.query('DELETE FROM posts WHERE id = $1', [id]);
    res.json({ message: 'Post deletado com sucesso' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao deletar post' });
  }
}

module.exports = { getPosts, getPostById, createPost, updatePost, deletePost };
