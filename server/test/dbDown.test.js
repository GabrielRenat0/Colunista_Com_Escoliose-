// Com o banco fora do ar, a API responde com erro em JSON, sem detalhes
// internos, e registra o erro no log.
const { pool, api, createUser, bearer, resetDb } = require('./helpers');

let token;
let consoleError;

beforeAll(async () => {
  await resetDb();
  ({ token } = await createUser());
  await pool.end(); // daqui em diante, toda consulta falha
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(() => consoleError.mockRestore());

describe('banco fora do ar', () => {
  it.each([
    ['listar posts', (c) => c.get('/api/posts'), 500, 'Erro ao buscar posts'],
    ['ver um post', (c) => c.get('/api/posts/1'), 500, 'Erro ao buscar post'],
    ['categorias', (c) => c.get('/api/categories'), 500, 'Erro ao buscar categorias'],
    [
      'login',
      (c) => c.post('/api/auth/login').send({ email: 'a@teste.dev', password: 'senha-de-teste' }),
      500,
      'Erro ao fazer login',
    ],
    [
      'rota com login',
      (c) => c.get('/api/auth/me').set(bearer(token)),
      500,
      'Erro ao validar a sessão',
    ],
  ])('%s responde %i com uma mensagem nossa', async (_, call, status, message) => {
    consoleError.mockClear();
    const res = await call(api());
    expect(res.status).toBe(status);
    expect(res.body).toEqual({ error: message });
    expect(consoleError).toHaveBeenCalled();
  });

  it('o health check responde 503, e o ping continua 200', async () => {
    const health = await api().get('/api/health');
    expect(health.status).toBe(503);
    expect(health.body).toEqual({ status: 'error', db: 'indisponível' });
    expect((await api().get('/api/ping')).status).toBe(200);
  });
});
