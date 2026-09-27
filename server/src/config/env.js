const path = require('path');
const dotenv = require('dotenv');

// O backend pode ser executado a partir de server/ ou da raiz do projeto.
// Mantemos server/.env como fonte principal e usamos o .env.local do Neon
// como fallback para variáveis que ainda não estiverem definidas.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({
  path: path.resolve(__dirname, '../../../.env.local'),
  override: false,
});
