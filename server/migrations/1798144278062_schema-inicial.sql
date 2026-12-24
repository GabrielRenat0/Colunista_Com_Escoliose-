-- Up Migration
-- Schema que já existia antes das migrations (era criado pelo antigo
-- src/config/migrate.js). Com IF NOT EXISTS, num banco que já tem as tabelas
-- esta migration não muda nada: só fica registrada como aplicada.
--
-- De propósito, ela não pode ser desfeita: isso apagaria todos os dados.

CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100)        NOT NULL,
  email      VARCHAR(150) UNIQUE NOT NULL,
  password   VARCHAR(255)        NOT NULL,
  role       VARCHAR(20)         NOT NULL DEFAULT 'user',
  created_at TIMESTAMP           NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posts (
  id         SERIAL PRIMARY KEY,
  title      VARCHAR(255)  NOT NULL,
  content    TEXT          NOT NULL,
  category   VARCHAR(100)  NOT NULL DEFAULT 'Geral',
  image_url  VARCHAR(500),
  author_id  INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP     NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP     NOT NULL DEFAULT NOW()
);
