/** A factory that ran before a person could connect several repos keeps its connections. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { openPool } from './open.ts';
import { testDatabase } from './test-database.ts';

const MIGRATIONS = new URL('./migrations/', import.meta.url);

let database: Awaited<ReturnType<typeof testDatabase>>;
before(async () => {
  database = await testDatabase();
});
after(() => database?.drop());

test('a repo connected before keeps its place, with main as its parent branch', async () => {
  await beforeSeveralRepos();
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

async function beforeSeveralRepos(): Promise<void> {
  const old = new pg.Client({ connectionString: database.connectionString });
  await old.connect();
  await old.query('create table migrations (name text primary key, applied_at timestamptz)');
  for (const file of (await readdir(MIGRATIONS)).sort().filter((name) => name < '006')) {
    await old.query(await readFile(new URL(file, MIGRATIONS), 'utf8'));
    await old.query('insert into migrations values ($1, now())', [file]);
  }
  await old.query(`insert into users (email) values ('asha@example.com')`);
  await old.query(`insert into github_links select id, 1, 2, 'acme', 'shop' from users`);
  await old.end();
}
