const path = require('path');
const dotenv = require('dotenv');

// O backend pode ser executado a partir de server/ ou da raiz do projeto.
// Mantemos server/.env como fonte principal e usamos o .env.local do Neon
// como fallback para variáveis que ainda não estiverem definidas.
// Nos testes (NODE_ENV=test) nada é lido daqui: o banco vem só do
// TEST_DATABASE_URL (ver server/test/env.js), para um teste nunca cair no
// banco de desenvolvimento ou no de produção.
if (process.env.NODE_ENV !== 'test') {
  // quiet: o dotenv 17+ imprime um aviso a cada arquivo carregado.
  dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });
  dotenv.config({
    path: path.resolve(__dirname, '../../../.env.local'),
    override: false,
    quiet: true,
  });
}
