const jwt = require('jsonwebtoken');
const { pool, api, resetDb, createUser, bearer } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('POST /api/auth/register', () => {
  it('cria a conta e devolve o usuário (sem a senha) e um token', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: '  Ana  ', email: ' Ana@Teste.DEV ', password: 'senha-forte-1' });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      name: 'Ana',
      email: 'ana@teste.dev',
      role: 'user',
    });
    expect(res.body.token).toEqual(expect.any(String));

    const { rows } = await pool.query('SELECT password FROM users WHERE id = $1', [
      res.body.user.id,
    ]);
    expect(rows[0].password).not.toBe('senha-forte-1'); // guardada como hash
  });

  it('recusa e-mail já cadastrado, sem diferenciar maiúsculas (409)', async () => {
    const { email } = await createUser();
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Outra', email: email.toUpperCase(), password: 'senha-forte-1' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('E-mail já cadastrado');
  });

  it.each([
    ['sem campos', {}, 'Todos os campos são obrigatórios'],
    [
      'e-mail inválido',
      { name: 'Ana', email: 'ana@', password: 'senha-forte-1' },
      'E-mail inválido',
    ],
    [
      'senha curta',
      { name: 'Ana', email: 'ana@teste.dev', password: '1234567' },
      'Senha deve ter no mínimo 8 caracteres',
    ],
    [
      'senha acima de 72 bytes',
      { name: 'Ana', email: 'ana@teste.dev', password: 'é'.repeat(37) },
      'Senha deve ter no máximo 72 caracteres',
    ],
    [
      'nome longo',
      { name: 'a'.repeat(101), email: 'ana@teste.dev', password: 'senha-forte-1' },
      'Nome deve ter no máximo 100 caracteres',
    ],
    [
      'senha que não é texto',
      { name: 'Ana', email: 'ana@teste.dev', password: 12345678 },
      'Senha deve ter no mínimo 8 caracteres',
    ],
  ])('valida os dados: %s (400)', async (_, body, message) => {
    const res = await api().post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });

  it('limita os cadastros a 10 por hora a partir do mesmo IP', async () => {
    const client = api(); // mesmo IP em todas as chamadas
    for (let i = 0; i < 10; i += 1) {
      const res = await client.post('/api/auth/register').send({});
      expect(res.status).toBe(400); // conta mesmo quando o cadastro falha
    }
    const blocked = await client.post('/api/auth/register').send({});
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Muitos cadastros/);

    // Outro IP continua podendo se cadastrar.
    const other = await api().post('/api/auth/register').send({});
    expect(other.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('entra com e-mail e senha certos, sem diferenciar maiúsculas no e-mail', async () => {
    const { user, email, password } = await createUser();
    const res = await api().post('/api/auth/login').send({ email: email.toUpperCase(), password });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, email, role: 'user' });
    expect(res.body.user).not.toHaveProperty('password');
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).id).toBe(user.id);
  });

  it('recusa senha errada e e-mail desconhecido com a mesma mensagem (401)', async () => {
    const { email } = await createUser();
    const wrongPassword = await api()
      .post('/api/auth/login')
      .send({ email, password: 'senha-errada-1' });
    const unknownEmail = await api()
      .post('/api/auth/login')
      .send({ email: 'ninguem@teste.dev', password: 'senha-errada-1' });

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Credenciais inválidas');
    }
  });

  it('pede e-mail e senha (400)', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'ana@teste.dev' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('E-mail e senha são obrigatórios');
  });

  it('bloqueia o IP depois de 10 tentativas erradas, sem contar os logins certos', async () => {
    const { email, password } = await createUser();
    const client = api();
    const fail = () => client.post('/api/auth/login').send({ email, password: 'senha-errada-1' });

    for (let i = 0; i < 9; i += 1) expect((await fail()).status).toBe(401);
    // Logins certos no meio não entram na conta.
    for (let i = 0; i < 3; i += 1) {
      expect((await client.post('/api/auth/login').send({ email, password })).status).toBe(200);
    }
    const tenth = await fail();
    expect(tenth.status).toBe(401);
    expect(tenth.headers['ratelimit-policy']).toMatch(/^"10-in-15min"; q=10; w=900/);

    const blocked = await fail();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toBe('Muitas tentativas de login. Tente de novo em 15 minutos.');
    // Bloqueado inclusive com a senha certa.
    expect((await client.post('/api/auth/login').send({ email, password })).status).toBe(429);

    // Outro IP não é afetado.
    expect((await api().post('/api/auth/login').send({ email, password })).status).toBe(200);
  });
});

describe('GET /api/auth/me', () => {
  it('devolve o usuário do token', async () => {
    const { user, token } = await createUser();
    const res = await api().get('/api/auth/me').set(bearer(token));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: user.id,
      name: user.name,
      email: user.email,
      role: 'user',
    });
    expect(res.body).not.toHaveProperty('password');
  });

  it('lê o papel do banco a cada requisição, não do token', async () => {
    const { user, token } = await createUser();
    await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [user.id]);

    const res = await api().get('/api/auth/me').set(bearer(token));
    expect(res.body.role).toBe('admin');
  });

  it('recusa requisição sem token (401)', async () => {
    const res = await api().get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Token não fornecido');
  });

  it.each([
    ['assinado com outro segredo', () => jwt.sign({ id: 1 }, 'outro-segredo')],
    ['sem assinatura (alg none)', () => jwt.sign({ id: 1 }, null, { algorithm: 'none' })],
    ['expirado', () => jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: -10 })],
    ['com id que não é número', () => jwt.sign({ id: '1' }, process.env.JWT_SECRET)],
    ['malformado', () => 'isto-nao-e-um-jwt'],
  ])('recusa token %s (401)', async (_, makeToken) => {
    const res = await api().get('/api/auth/me').set(bearer(makeToken()));
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Token inválido ou expirado');
  });

  it('recusa token válido de um usuário que foi apagado (401)', async () => {
    const { user, token } = await createUser();
    await pool.query('DELETE FROM users WHERE id = $1', [user.id]);

    const res = await api().get('/api/auth/me').set(bearer(token));
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Usuário não encontrado');
  });
});

describe('compatibilidade', () => {
  it('aceita senhas guardadas pelo bcryptjs 2 (hash $2a$), como as das contas atuais', async () => {
    // Gerado com bcryptjs 2.4.3 para a senha "senha-antiga-123".
    const legacyHash = '$2a$04$do/94Ee2YaAp.ghb4f5TAOKJUGpf.cFK954yxMj8yVa/6Hc7SKqyq';
    await pool.query("INSERT INTO users (name, email, password) VALUES ('Antiga', $1, $2)", [
      'antiga@teste.dev',
      legacyHash,
    ]);

    const ok = await api()
      .post('/api/auth/login')
      .send({ email: 'antiga@teste.dev', password: 'senha-antiga-123' });
    expect(ok.status).toBe(200);

    const wrong = await api()
      .post('/api/auth/login')
      .send({ email: 'antiga@teste.dev', password: 'senha-antiga-124' });
    expect(wrong.status).toBe(401);
  });

  it.each([
    ['sem corpo', (req) => req],
    ['com corpo que não é JSON', (req) => req.set('Content-Type', 'text/plain').send('oi')],
  ])('cadastro e login %s respondem 400', async (_, prepare) => {
    const register = await prepare(api().post('/api/auth/register'));
    expect(register.status).toBe(400);
    expect(register.body.error).toBe('Todos os campos são obrigatórios');

    const login = await prepare(api().post('/api/auth/login'));
    expect(login.status).toBe(400);
    expect(login.body.error).toBe('E-mail e senha são obrigatórios');
  });
});
