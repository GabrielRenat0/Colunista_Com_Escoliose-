// Partes do app que não são de uma rota só: saúde, categorias, erros,
// cabeçalhos de segurança e CORS.
const { pool, api } = require('./helpers');

afterAll(() => pool.end());

describe('saúde', () => {
  it('GET /api/ping responde sem tocar no banco', async () => {
    const res = await api().get('/api/ping');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/health confere o banco', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'ok' });
  });
});

describe('GET /api/categories', () => {
  it('lista as 9 categorias na ordem do site, com cache de 5 minutos', async () => {
    const res = await api().get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    expect(res.body.map((c) => c.name)).toEqual([
      'Futebol',
      'Basquete',
      'Automobilismo',
      'Tênis',
      'MMA',
      'Futebol Americano',
      'Vôlei',
      'Natação',
      'Geral',
    ]);
    expect(res.body[3]).toEqual({ id: expect.any(Number), name: 'Tênis', slug: 'tenis' });
  });
});

describe('erros', () => {
  it('rota desconhecida responde 404 em JSON', async () => {
    const res = await api().get('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Rota não encontrada' });
  });

  it('URL com "%" inválido responde 400', async () => {
    const res = await api().get('/api/posts/%E0%A4%A');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Requisição inválida' });
  });

  it('JSON malformado responde 400, sem detalhes internos', async () => {
    const res = await api()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'JSON inválido no corpo da requisição' });
  });

  it('corpo grande demais responde 413', async () => {
    const res = await api()
      .post('/api/auth/login')
      .send({ email: 'a@teste.dev', password: 'x'.repeat(200 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'Corpo da requisição muito grande' });
  });

  it('charset que não é UTF responde 415', async () => {
    const res = await api()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json; charset=iso-8859-1')
      .send('{}');
    expect(res.status).toBe(415);
    expect(res.body.error).toMatch(/^Charset não suportado/);
  });
});

describe('cabeçalhos', () => {
  it('tem os cabeçalhos de segurança do helmet e esconde o X-Powered-By', async () => {
    const res = await api().get('/api/ping');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
  });

  it('o CORS libera só as origens do CLIENT_URL', async () => {
    const allowed = await api().get('/api/ping').set('Origin', 'http://localhost:3000');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const other = await api().get('/api/ping').set('Origin', 'https://outro-site.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});
