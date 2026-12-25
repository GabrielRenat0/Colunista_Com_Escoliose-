const {
  connectionConfig,
  describeTarget,
  withoutPooler,
  withVerifiedSsl,
} = require('../src/config/dbConfig');

const POOLED =
  'postgresql://user:segredo@ep-abc-123-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require';
const DIRECT =
  'postgresql://user:segredo@ep-abc-123.sa-east-1.aws.neon.tech/neondb?sslmode=require';

describe('configuração do banco', () => {
  const saved = {};
  const keys = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'];
  beforeEach(() =>
    keys.forEach((k) => {
      saved[k] = process.env[k];
      delete process.env[k];
    }),
  );
  afterEach(() =>
    keys.forEach((k) => {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }),
  );

  it('withoutPooler tira o "-pooler" só do host do Neon', () => {
    expect(withoutPooler(POOLED)).toBe(DIRECT);
    expect(withoutPooler(DIRECT)).toBe(DIRECT);
    expect(withoutPooler('não é url')).toBe('não é url');
  });

  it('withVerifiedSsl troca require/prefer/verify-ca por verify-full', () => {
    expect(withVerifiedSsl(DIRECT)).toBe(DIRECT.replace('sslmode=require', 'sslmode=verify-full'));
    expect(withVerifiedSsl('postgres://h/db?a=1&sslmode=prefer')).toBe(
      'postgres://h/db?a=1&sslmode=verify-full',
    );
    expect(withVerifiedSsl('postgres://h/db?sslmode=disable')).toBe(
      'postgres://h/db?sslmode=disable',
    );
  });

  it('a API usa o DATABASE_URL; as migrations, o host direto', () => {
    process.env.DATABASE_URL = POOLED;
    expect(connectionConfig().connectionString).toContain('-pooler.');
    expect(connectionConfig({ direct: true }).connectionString).not.toContain('-pooler.');

    process.env.DATABASE_URL_UNPOOLED = 'postgresql://u:p@outro-host/db';
    expect(connectionConfig({ direct: true }).connectionString).toBe(
      'postgresql://u:p@outro-host/db',
    );
  });

  it('describeTarget mostra host e banco, nunca a senha', () => {
    process.env.DATABASE_URL = POOLED;
    const target = describeTarget(connectionConfig());
    expect(target).toBe('ep-abc-123-pooler.sa-east-1.aws.neon.tech/neondb');
    expect(target).not.toContain('segredo');
  });
});
