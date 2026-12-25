// Confere que as seções "Down Migration" funcionam: desfaz todas as que podem
// ser desfeitas e aplica de novo. A inicial não tem Down (apagaria os dados).
const { pool, resetDb } = require('./helpers');
const { runMigrations } = require('../src/config/migrate');

const quiet = { debug() {}, info() {}, warn: console.warn, error: console.error };

async function tableExists(name) {
  const { rows } = await pool.query('SELECT to_regclass($1) AS t', [name]);
  return rows[0].t !== null;
}

afterAll(() => pool.end());

it('desfaz e reaplica as migrations sem erro', async () => {
  await resetDb();
  const { rows: before } = await pool.query('SELECT name FROM pgmigrations ORDER BY id');
  const reversible = before.length - 1;

  for (let i = 0; i < reversible; i += 1) {
    expect(await runMigrations({ direction: 'down', log: quiet })).toHaveLength(1);
  }
  expect(await tableExists('categories')).toBe(false);
  const { rows: left } = await pool.query('SELECT name FROM pgmigrations');
  expect(left.map((r) => r.name)).toEqual([before[0].name]);

  const reapplied = await runMigrations({ log: quiet });
  expect(reapplied).toHaveLength(reversible);
  expect(await tableExists('categories')).toBe(true);
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM categories');
  expect(rows[0].n).toBe(9);
});
