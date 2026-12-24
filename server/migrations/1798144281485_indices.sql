-- Up Migration
-- A listagem ordena por data, com o id para desempatar, com ou sem filtro de categoria.
CREATE INDEX IF NOT EXISTS posts_created_at_idx
  ON posts (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS posts_category_created_at_idx
  ON posts (category, created_at DESC, id DESC);

-- Usado ao apagar um usuário (ON DELETE CASCADE) e nas buscas por autor.
CREATE INDEX IF NOT EXISTS posts_author_id_idx
  ON posts (author_id);

-- Um e-mail por conta, sem diferenciar maiúsculas. O login busca por lower(email).
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key
  ON users (lower(email));

-- Down Migration
DROP INDEX IF EXISTS users_email_lower_key;
DROP INDEX IF EXISTS posts_author_id_idx;
DROP INDEX IF EXISTS posts_category_created_at_idx;
DROP INDEX IF EXISTS posts_created_at_idx;
