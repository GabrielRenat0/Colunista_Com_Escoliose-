const { pool, api, resetDb, createUser, createPost, bearer } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

// Datas crescentes, para controlar a ordem da listagem.
const day = (n) => new Date(Date.UTC(2026, 0, n, 12));

describe('GET /api/posts', () => {
  it('lista vazia quando não há posts', async () => {
    const res = await api().get('/api/posts');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      posts: [],
      pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });
  });

  it('lista do mais novo para o mais antigo, só com o começo do texto', async () => {
    const { user } = await createUser();
    await createPost(user.id, { title: 'Antigo', created_at: day(1) });
    await createPost(user.id, {
      title: 'Novo',
      content: 'x'.repeat(400),
      category: 'MMA',
      created_at: day(3),
    });
    await createPost(user.id, { title: 'Meio', created_at: day(2) });

    const res = await api().get('/api/posts');
    expect(res.status).toBe(200);
    expect(res.body.posts.map((p) => p.title)).toEqual(['Novo', 'Meio', 'Antigo']);

    const [first] = res.body.posts;
    expect(first).not.toHaveProperty('content');
    expect(first.excerpt).toHaveLength(300);
    expect(first).toMatchObject({ category: 'MMA', author_id: user.id, author_name: user.name });
    expect(first).not.toHaveProperty('total_count');
  });

  it('pagina os resultados', async () => {
    const { user } = await createUser();
    for (let n = 1; n <= 3; n += 1)
      await createPost(user.id, { title: `Post ${n}`, created_at: day(n) });

    const page1 = await api().get('/api/posts?limit=2');
    expect(page1.body.posts.map((p) => p.title)).toEqual(['Post 3', 'Post 2']);
    expect(page1.body.pagination).toEqual({ total: 3, page: 1, limit: 2, totalPages: 2 });

    const page2 = await api().get('/api/posts?limit=2&page=2');
    expect(page2.body.posts.map((p) => p.title)).toEqual(['Post 1']);

    // Além do fim: nenhuma linha, mas o total continua certo.
    const page3 = await api().get('/api/posts?limit=2&page=3');
    expect(page3.body.posts).toEqual([]);
    expect(page3.body.pagination).toEqual({ total: 3, page: 3, limit: 2, totalPages: 2 });
  });

  it.each([
    ['page inválida vira 1', '?page=abc', { page: 1, limit: 10 }],
    ['page negativa vira 1', '?page=-2', { page: 1, limit: 10 }],
    ['limit acima de 50 vira 50', '?limit=999', { page: 1, limit: 50 }],
    ['limit 0 vira o padrão', '?limit=0', { page: 1, limit: 10 }],
    ['page acima do INTEGER vira 1', '?page=99999999999', { page: 1, limit: 10 }],
  ])('corrige parâmetros: %s', async (_, query, expected) => {
    const res = await api().get(`/api/posts${query}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination).toMatchObject(expected);
  });

  it('filtra por categoria', async () => {
    const { user } = await createUser();
    await createPost(user.id, { title: 'Luta', category: 'MMA' });
    await createPost(user.id, { title: 'Gol', category: 'Futebol' });

    const res = await api().get('/api/posts?category=MMA');
    expect(res.body.posts.map((p) => p.title)).toEqual(['Luta']);
    expect(res.body.pagination.total).toBe(1);

    const none = await api().get(`/api/posts?category=${encodeURIComponent('Natação')}`);
    expect(none.body.posts).toEqual([]);
  });
});

describe('GET /api/posts/:id', () => {
  it('devolve o post completo, com o autor', async () => {
    const { user } = await createUser();
    const post = await createPost(user.id, { title: 'Completo', content: 'Texto inteiro' });

    const res = await api().get(`/api/posts/${post.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: post.id,
      title: 'Completo',
      content: 'Texto inteiro',
      author_id: user.id,
      author_name: user.name,
    });
  });

  it.each(['999', 'abc', '1.5', '0', '99999999999'])('responde 404 para o id %s', async (id) => {
    const res = await api().get(`/api/posts/${id}`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Post não encontrado');
  });
});

describe('POST /api/posts', () => {
  it('cria o post no nome de quem está logado, sem espaços nas pontas', async () => {
    const { user, token } = await createUser();
    const res = await api().post('/api/posts').set(bearer(token)).send({
      title: '  Título  ',
      content: ' Texto ',
      category: 'MMA',
      image_url: 'https://exemplo.com/a.png',
      author_id: 999,
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Título',
      content: 'Texto',
      category: 'MMA',
      image_url: 'https://exemplo.com/a.png',
      author_id: user.id, // o author_id do corpo é ignorado
    });
  });

  it('usa a categoria Geral e image_url null quando não vêm', async () => {
    const { token } = await createUser();
    const res = await api()
      .post('/api/posts')
      .set(bearer(token))
      .send({ title: 'T', content: 'C' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ category: 'Geral', image_url: null });
  });

  it('exige login (401)', async () => {
    const res = await api().post('/api/posts').send({ title: 'T', content: 'C' });
    expect(res.status).toBe(401);
  });

  it.each([
    ['sem título', { content: 'C' }, 'Título e conteúdo são obrigatórios'],
    [
      'só espaços no conteúdo',
      { title: 'T', content: '   ' },
      'Título e conteúdo são obrigatórios',
    ],
    ['título que não é texto', { title: 123, content: 'C' }, 'Título e conteúdo são obrigatórios'],
    [
      'título longo',
      { title: 'a'.repeat(256), content: 'C' },
      'Título deve ter no máximo 255 caracteres',
    ],
    [
      'categoria que não existe',
      { title: 'T', content: 'C', category: 'Xadrez' },
      'Categoria inválida',
    ],
    [
      'imagem javascript:',
      { title: 'T', content: 'C', image_url: 'javascript:alert(1)' },
      expect.stringMatching(/^URL da imagem inválida/),
    ],
  ])('valida os dados: %s (400)', async (_, body, message) => {
    const { token } = await createUser();
    const res = await api().post('/api/posts').set(bearer(token)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(message);
  });
});

describe('PUT /api/posts/:id', () => {
  it('altera só os campos enviados e atualiza o updated_at', async () => {
    const { user, token } = await createUser();
    const post = await createPost(user.id, { title: 'Antes', content: 'Mantido', category: 'MMA' });

    const res = await api()
      .put(`/api/posts/${post.id}`)
      .set(bearer(token))
      .send({ title: 'Depois' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Depois', content: 'Mantido', category: 'MMA' });
    expect(new Date(res.body.updated_at).getTime()).toBeGreaterThan(
      new Date(post.updated_at).getTime(),
    );
  });

  it('não mexe no updated_at quando nada muda', async () => {
    const { user, token } = await createUser();
    const post = await createPost(user.id, { title: 'Igual' });

    const res = await api()
      .put(`/api/posts/${post.id}`)
      .set(bearer(token))
      .send({ title: 'Igual' });
    expect(res.status).toBe(200);
    expect(res.body.updated_at).toBe(post.updated_at.toISOString());
  });

  it('image_url vazio remove a imagem', async () => {
    const { user, token } = await createUser();
    const post = await createPost(user.id, { image_url: 'https://exemplo.com/a.png' });

    const res = await api().put(`/api/posts/${post.id}`).set(bearer(token)).send({ image_url: '' });
    expect(res.status).toBe(200);
    expect(res.body.image_url).toBeNull();
  });

  it('não deixa editar post de outra pessoa (403), mas o admin pode', async () => {
    const { user: author } = await createUser();
    const { token: otherToken } = await createUser();
    const { token: adminToken } = await createUser({ role: 'admin' });
    const post = await createPost(author.id);

    const other = await api()
      .put(`/api/posts/${post.id}`)
      .set(bearer(otherToken))
      .send({ title: 'Invadido' });
    expect(other.status).toBe(403);
    expect(other.body.error).toBe('Sem permissão para editar este post');

    const admin = await api()
      .put(`/api/posts/${post.id}`)
      .set(bearer(adminToken))
      .send({ title: 'Moderado' });
    expect(admin.status).toBe(200);
    expect(admin.body.title).toBe('Moderado');
  });

  it.each([
    ['título vazio', { title: '' }, 'Título e conteúdo não podem ficar vazios'],
    ['categoria que não existe', { category: 'Xadrez' }, 'Categoria inválida'],
    [
      'imagem ftp:',
      { image_url: 'ftp://exemplo.com/a.png' },
      expect.stringMatching(/^URL da imagem inválida/),
    ],
  ])('valida os dados: %s (400)', async (_, body, message) => {
    const { user, token } = await createUser();
    const post = await createPost(user.id);
    const res = await api().put(`/api/posts/${post.id}`).set(bearer(token)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(message);
  });

  it('responde 404 para post que não existe', async () => {
    const { token } = await createUser();
    const res = await api().put('/api/posts/999').set(bearer(token)).send({ title: 'X' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/posts/:id', () => {
  it('a autora apaga o próprio post', async () => {
    const { user, token } = await createUser();
    const post = await createPost(user.id);

    const res = await api().delete(`/api/posts/${post.id}`).set(bearer(token));
    expect(res.status).toBe(200);
    expect((await api().get(`/api/posts/${post.id}`)).status).toBe(404);
  });

  it('não deixa apagar post de outra pessoa (403), mas o admin pode', async () => {
    const { user: author } = await createUser();
    const { token: otherToken } = await createUser();
    const { token: adminToken } = await createUser({ role: 'admin' });
    const post = await createPost(author.id);

    const other = await api().delete(`/api/posts/${post.id}`).set(bearer(otherToken));
    expect(other.status).toBe(403);
    expect(other.body.error).toBe('Sem permissão para deletar este post');
    expect((await api().get(`/api/posts/${post.id}`)).status).toBe(200);

    const admin = await api().delete(`/api/posts/${post.id}`).set(bearer(adminToken));
    expect(admin.status).toBe(200);
  });

  it('exige login (401) e responde 404 para post que não existe', async () => {
    const { user, token } = await createUser();
    const post = await createPost(user.id);

    expect((await api().delete(`/api/posts/${post.id}`)).status).toBe(401);
    expect((await api().delete('/api/posts/999').set(bearer(token))).status).toBe(404);
  });
});

describe('requisições fora do padrão', () => {
  it('criar post sem corpo responde 400; editar sem corpo não muda nada', async () => {
    const { user, token } = await createUser();
    const create = await api().post('/api/posts').set(bearer(token));
    expect(create.status).toBe(400);
    expect(create.body.error).toBe('Título e conteúdo são obrigatórios');

    const post = await createPost(user.id, { title: 'Intacto' });
    const update = await api().put(`/api/posts/${post.id}`).set(bearer(token));
    expect(update.status).toBe(200);
    expect(update.body.title).toBe('Intacto');
  });

  it('parâmetros repetidos ou com colchetes na URL são ignorados', async () => {
    const { user } = await createUser();
    await createPost(user.id, { title: 'Luta', category: 'MMA' });
    await createPost(user.id, { title: 'Gol', category: 'Futebol' });

    const repeated = await api().get('/api/posts?category=MMA&category=Futebol');
    expect(repeated.status).toBe(200);
    expect(repeated.body.posts).toHaveLength(2); // sem filtro

    const brackets = await api().get('/api/posts?page[x]=2&limit[y]=1');
    expect(brackets.status).toBe(200);
    expect(brackets.body.pagination).toMatchObject({ page: 1, limit: 10 });
  });
});
