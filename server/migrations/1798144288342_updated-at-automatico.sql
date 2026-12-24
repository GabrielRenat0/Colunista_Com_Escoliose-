-- Up Migration
-- O banco atualiza o updated_at sozinho. O WHEN ignora os UPDATEs que não
-- mudam nada, para não marcar como editado um post que ficou igual.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER posts_set_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW
  WHEN (OLD.* IS DISTINCT FROM NEW.*)
  EXECUTE FUNCTION set_updated_at();

-- Down Migration
DROP TRIGGER IF EXISTS posts_set_updated_at ON posts;
DROP FUNCTION IF EXISTS set_updated_at();
