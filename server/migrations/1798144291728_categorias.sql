-- Up Migration
-- Uma lista só de categorias. Antes ela ficava repetida no client e no server.
CREATE TABLE IF NOT EXISTS categories (
  id       SERIAL       PRIMARY KEY,
  name     VARCHAR(100) NOT NULL UNIQUE,
  slug     VARCHAR(100) NOT NULL UNIQUE,
  position SMALLINT     NOT NULL DEFAULT 0  -- ordem em que aparecem no site
);

INSERT INTO categories (name, slug, position) VALUES
  ('Futebol',           'futebol',           1),
  ('Basquete',          'basquete',          2),
  ('Automobilismo',     'automobilismo',     3),
  ('Tênis',             'tenis',             4),
  ('MMA',               'mma',               5),
  ('Futebol Americano', 'futebol-americano', 6),
  ('Vôlei',             'volei',             7),
  ('Natação',           'natacao',           8),
  ('Geral',             'geral',             9)
ON CONFLICT (name) DO NOTHING;

-- posts.category continua guardando o nome, então o código antigo segue
-- funcionando. Com ON UPDATE CASCADE, renomear uma categoria atualiza os posts
-- dela. Uma categoria com posts não pode ser apagada.
ALTER TABLE posts
  ADD CONSTRAINT posts_category_fkey
  FOREIGN KEY (category) REFERENCES categories (name) ON UPDATE CASCADE;

-- Down Migration
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_category_fkey;
DROP TABLE IF EXISTS categories;
