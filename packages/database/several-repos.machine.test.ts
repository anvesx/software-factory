/** A factory that ran before a person could connect several repos keeps its connections. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openPool } from './open.ts';
import { testDatabase } from './test-database.ts';
import { upgradedUntil } from './test-old-database.ts';

const OLD_CONNECTION = [
  `insert into users (email) values ('asha@example.com')`,
  `insert into github_links select id, 1, 2, 'acme', 'shop' from users`,
];

let database: Awaited<ReturnType<typeof testDatabase>>;
before(async () => {
  database = await testDatabase();
});
after(() => database?.drop());

test('a repo connected before keeps its place, with main as its parent branch', async () => {
  await upgradedUntil('006', database.connectionString, OLD_CONNECTION);
  const pool = await openPool(database.connectionString);
  const { rows } = await pool.query('select owner, repo, parent_branch from github_links');
  assert.deepEqual(rows, [{ owner: 'acme', repo: 'shop', parent_branch: 'main' }]);

  const add = `insert into github_links
    (user_id, installation_id, repository_id, owner, repo, parent_branch)
    select id, 1, $1, 'acme', 'till', $2 from users`;
  await assert.rejects(pool.query(add, [3, null]), { code: '23502' });
  await pool.query(add, [3, 'dev']);
  await assert.rejects(pool.query(add, [3, 'dev']), { code: '23505' });
  await pool.end();
});
