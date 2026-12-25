// Ambiente dos testes. Roda antes de carregar o app, tanto no globalSetup
// (migrations) quanto em cada arquivo de teste (via helpers.js).
//
// O banco vem só do TEST_DATABASE_URL: da variável de ambiente ou, se ela não
// existir, do server/.env (só essa chave é lida de lá). Os testes apagam
// todos os usuários e posts desse banco, por isso o nome dele precisa
// terminar em "_test".
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

function readTestDatabaseUrl() {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const file = path.resolve(__dirname, '../.env');
  if (!fs.existsSync(file)) return undefined;
  return dotenv.parse(fs.readFileSync(file)).TEST_DATABASE_URL;
}

function configureTestEnv() {
  const url = readTestDatabaseUrl();
  if (!url) {
    throw new Error(
      'Defina TEST_DATABASE_URL (um banco Postgres só para os testes, com nome terminado em "_test"). Veja o README.',
    );
  }

  let host;
  let database;
  try {
    const parsed = new URL(url);
    host = parsed.hostname;
    database = decodeURIComponent(parsed.pathname.slice(1));
  } catch {
    throw new Error('TEST_DATABASE_URL não é uma URL válida.');
  }
  if (!database.endsWith('_test')) {
    throw new Error(
      `O banco dos testes precisa terminar em "_test" (recebido: "${database}"): os testes apagam os dados dele.`,
    );
  }

  // NODE_ENV=test faz o src/config/env.js ignorar os arquivos .env.
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = url;
  process.env.DATABASE_URL_UNPOOLED = url; // as migrations usam esta
  process.env.JWT_SECRET = 'segredo-usado-so-nos-testes';
  process.env.CLIENT_URL = 'http://localhost:3000';
  delete process.env.TRUST_PROXY; // padrão: 1 proxy
  delete process.env.DEBUG_IP;

  return { host, database };
}

module.exports = { configureTestEnv };
