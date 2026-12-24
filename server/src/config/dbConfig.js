// Configuração de conexão com o Postgres, usada pela API (db.js) e pelas
// migrations (migrate.js).

// O pg trata sslmode=prefer/require/verify-ca como verify-full (verifica o
// certificado) e avisa que isso muda no pg 9. Deixamos verify-full explícito
// para manter a verificação e tirar o aviso dos logs.
function withVerifiedSsl(url) {
  return url.replace(/([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/, '$1sslmode=verify-full');
}

// No Neon, o host com "-pooler" passa pelo PgBouncer em modo transação. As
// migrations usam um lock de sessão (advisory lock), que não funciona através
// dele, então precisam do host direto: o mesmo nome, sem o "-pooler".
function withoutPooler(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('-pooler.')) return url;
    parsed.hostname = parsed.hostname.replace('-pooler.', '.');
    return parsed.toString();
  } catch {
    return url;
  }
}

// direct: true é para as migrations. Usa o DATABASE_URL_UNPOOLED, se existir;
// senão, o DATABASE_URL sem o pooler.
function connectionConfig({ direct = false } = {}) {
  const url = direct
    ? process.env.DATABASE_URL_UNPOOLED || (process.env.DATABASE_URL && withoutPooler(process.env.DATABASE_URL))
    : process.env.DATABASE_URL;

  if (url) {
    return {
      connectionString: withVerifiedSsl(url),
      ssl: true, // TLS com verificação do certificado (o Neon tem certificado válido)
    };
  }
  return {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: false }
      : false,
  };
}

// "host/banco", sem usuário nem senha, para mostrar no log em qual banco
// um comando vai rodar.
function describeTarget(config) {
  if (config.connectionString) {
    try {
      const { hostname, pathname } = new URL(config.connectionString);
      return `${hostname}${pathname}`;
    } catch {
      return '(DATABASE_URL inválida)';
    }
  }
  return `${config.host || 'localhost'}:${config.port || 5432}/${config.database || ''}`;
}

module.exports = { connectionConfig, describeTarget, withoutPooler, withVerifiedSsl };
