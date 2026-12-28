/** The tables, against a real Postgres. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { openPool } from './open.ts';
import { testDatabase } from './test-database.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
before(async () => {
  database = await testDatabase();
});
after(() => database?.drop());

test('a database from version 1 keeps its runs and gains the new tables', async () => {
  const old = new pg.Client({ connectionString: database.connectionString });
  await old.connect();
  await old.query(await readFile(new URL('./migrations/001-runs.sql', import.meta.url), 'utf8'));
  await old.query(`insert into runs values
    ('old', 'local', 'V1-001', 'factory', 'closed', null, null, 1, 1, 'abc', now())`);
  await old.end();

  // Two programs open it at once.
  const pools = await Promise.all([1, 2].map(() => openPool(database.connectionString)));
  const [pool] = pools as [pg.Pool, pg.Pool];
  const { rows } = await pool.query('select id, owner_id from runs');
  assert.deepEqual(rows, [{ id: 'old', owner_id: null }]);
  const applied = await pool.query('select name from migrations order by name');
  assert.deepEqual(
    applied.rows.map((row) => row.name),
    [
      '001-runs.sql',
      '002-people.sql',
      '003-connections.sql',
      '004-spending.sql',
      '005-github-accounts.sql',
      '006-several-repos.sql',
      '007-run-place.sql',
      '008-agent-calls.sql',
      '009-folders.sql',
      '010-messages.sql',
      '011-notifications.sql',
      '013-factory-switches.sql',
    ],
  );
  await Promise.all(pools.map((each) => each.end()));
});

test('one line of SQL makes the first admin, and an email counts once whatever its case', async () => {
  const pool = await openPool(database.connectionString);
  await pool.query(`insert into users (email, role) values ('asha@example.com', 'admin')`);
  const { rows } = await pool.query('select email, role, active, subject from users');
  assert.deepEqual(rows, [
    { email: 'asha@example.com', role: 'admin', active: true, subject: null },
  ]);
  await assert.rejects(pool.query(`insert into users (email) values ('Asha@Example.com')`), {
    constraint: 'one_user_per_email',
  });
  await assert.rejects(pool.query(`insert into users (email, role) values ('b@c.d', 'boss')`));
  await pool.end();
});

test('a table change that cannot get its lock gives up and keeps nothing', async () => {
  const pool = await openPool(database.connectionString);
  const busy = await pool.connect();
  try {
    await pool.query(`delete from migrations where name = '005-github-accounts.sql'`);
    await pool.query('drop table github_accounts');
    await busy.query('begin; lock table users in access exclusive mode');
    await assert.rejects(openPool(database.connectionString), { code: '55P03' });
    const { rows } = await pool.query(`select to_regclass('github_accounts') as made`);
    assert.deepEqual(rows, [{ made: null }]);
  } finally {
    await busy.query('rollback');
    busy.release();
    await pool.end();
  }
});
