/** A run that started before runs kept their parent branch still finishes against `main`. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openPool } from './open.ts';
import { testDatabase } from './test-database.ts';
import { upgradedUntil } from './test-old-database.ts';

const OLD_RUN = `insert into runs (id, customer_id, ticket_id, repo, state, attempt,
  factory_version, version, updated_at)
  values ('old', 'devx', 'T1', 'acme/shop', 'received', 1, 'v', 1, now())`;

let database: Awaited<ReturnType<typeof testDatabase>>;
before(async () => {
  database = await testDatabase();
});
after(() => database?.drop());

test('an old run gets main and no repo number, and a new run must name its branch', async () => {
  await upgradedUntil('007', database.connectionString, [OLD_RUN]);
  const pool = await openPool(database.connectionString);
  const { rows } = await pool.query('select repository_id, parent_branch from runs');
  assert.deepEqual(rows, [{ repository_id: null, parent_branch: 'main' }]);

  const add = `insert into runs (id, customer_id, ticket_id, repo, state, attempt, factory_version,
    version, updated_at) values ('new', 'devx', 'T2', 'acme/shop', 'received', 1, 'v', 1, now())`;
  await assert.rejects(pool.query(add), { code: '23502' });
  await pool.end();
});
