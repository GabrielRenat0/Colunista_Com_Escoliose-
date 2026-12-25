// Funções comuns dos testes da API. Carregar este arquivo já configura o
// ambiente (ver env.js) antes do app.
const { configureTestEnv } = require('./env');

configureTestEnv();

const bcrypt = require('bcryptjs');
const supertest = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

// Apaga usuários e posts. As categorias vêm da migration e ficam.
async function resetDb() {
  await pool.query('TRUNCATE posts, users RESTART IDENTITY CASCADE');
}

// Um IP diferente a cada chamada, via X-Forwarded-For (o app confia em 1
// proxy). Assim o limite de tentativas de um teste não afeta os outros.
let ipCount = 0;
function nextIp() {
  ipCount += 1;
  return `10.0.${Math.floor(ipCount / 250)}.${(ipCount % 250) + 1}`;
}

// Requisição à API vinda de um IP novo.
function api() {
  const agent = supertest(app);
  const ip = nextIp();
  const withIp = (method) => (url) => agent[method](url).set('X-Forwarded-For', ip);
  return {
    get: withIp('get'),
    post: withIp('post'),
    put: withIp('put'),
    delete: withIp('delete'),
  };
}

let userCount = 0;
// Cria um usuário direto no banco e faz login pela API.
async function createUser({ role = 'user', password = 'senha-de-teste-123' } = {}) {
  userCount += 1;
  const email = `usuario${userCount}@teste.dev`;
  // Custo 4 no bcrypt: rápido para os testes (o app usa 10 no cadastro).
  const hash = await bcrypt.hash(password, 4);
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
    [`Usuário ${userCount}`, email, hash, role],
  );
  const res = await api().post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login do usuário de teste falhou: ${res.status}`);
  return { user: rows[0], token: res.body.token, email, password };
}

// Cria um post direto no banco.
async function createPost(authorId, overrides = {}) {
  const post = {
    title: 'Post de teste',
    content: 'Conteúdo do post de teste.',
    category: 'Geral',
    image_url: null,
    created_at: new Date(),
    ...overrides,
  };
  const { rows } = await pool.query(
    `INSERT INTO posts (title, content, category, image_url, author_id, created_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [post.title, post.content, post.category, post.image_url, authorId, post.created_at],
  );
  return rows[0];
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { app, pool, api, resetDb, createUser, createPost, bearer, nextIp };
