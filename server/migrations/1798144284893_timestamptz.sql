-- Up Migration
-- As datas foram gravadas em UTC (o fuso do banco é GMT). Com timestamptz, o pg
-- devolve o instante certo em qualquer fuso, inclusive no dev local (UTC-3),
-- onde as datas apareciam 3 h deslocadas.
ALTER TABLE users
  ALTER COLUMN created_at TYPE timestamptz USING created_at AT TIME ZONE 'UTC';

ALTER TABLE posts
  ALTER COLUMN created_at TYPE timestamptz USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN updated_at TYPE timestamptz USING updated_at AT TIME ZONE 'UTC';

-- Down Migration
ALTER TABLE posts
  ALTER COLUMN created_at TYPE timestamp USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN updated_at TYPE timestamp USING updated_at AT TIME ZONE 'UTC';

ALTER TABLE users
  ALTER COLUMN created_at TYPE timestamp USING created_at AT TIME ZONE 'UTC';
