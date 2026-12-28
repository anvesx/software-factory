/** Many syncs at once, and folders whose names collide, against a real Postgres. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testPool } from '#packages/database/test-pool.ts';
import { postgresFolders } from './postgres-folders.ts';

const { pool } = await testPool();
const folders = postgresFolders(pool);
const createdAt = '2026-03-01T12:00:00.000Z';
await pool.query(`insert into users (id, email, role, active) values
  ('a', 'a@example.com', 'requester', true), ('b', 'b@example.com', 'requester', true),
  ('d', 'd@example.com', 'requester', true)`);
await pool.query(`insert into runs
  (id, customer_id, ticket_id, repo, parent_branch, state, version, attempt, factory_version, updated_at)
  values ('run-1', 'c', 'V1-900', 'demo', 'main', 'building', 1, 1, 'abc', now())`);

test('eight calls at once for a new repository all get the same folder', async () => {
  const me = { customerId: 'c', ownerId: 'a' };

  // Forty new repositories, because one try alone often misses the moment they collide.
  for (let r = 0; r < 40; r++) {
    const found = await eightTimes((n) =>
      folders.repoFolder(me, `repo${r}`, { id: `a${r}-${n}`, name: `repo${r}`, createdAt }),
    );
    assert.equal(new Set(found.map((folder) => folder.id)).size, 1);
  }

  assert.equal((await folders.list(me)).length, 40);
});

test('a repository whose name another folder holds gets a folder with a number', async () => {
  const me = { customerId: 'c', ownerId: 'b' };
  await folders.repoFolder(me, 'old', { id: 'b1', name: 'old', createdAt });
  await folders.rename(me, 'b1', 'Demo');

  const second = await folders.repoFolder(me, 'demo', { id: 'b2', name: 'demo', createdAt });

  assert.deepEqual([second.id, second.name, second.repo], ['b2', 'demo 2', 'demo']);
});

test('eight calls at once for one run make one thread, and only its maker sees its own id', async () => {
  const me = { customerId: 'c', ownerId: 'd' };
  await folders.create(me, { id: 'd1', name: 'Work', repo: null, createdAt });

  const threads = await eightTimes(async (n) => {
    const draft = { id: `t${n}`, folderId: 'd1', runId: 'run-1', title: 'T', createdAt };
    return { mine: draft.id, got: (await folders.add(me, draft)).id };
  });

  assert.equal(threads.filter(({ mine, got }) => mine === got).length, 1);
  assert.equal(new Set(threads.map(({ got }) => got)).size, 1);
});

test('adding a run again leaves its archived thread archived', async () => {
  const me = { customerId: 'c', ownerId: 'd' };
  const held = await folders.forRun(me, 'run-1');
  assert.ok(held);
  await folders.change(me, held.id, { archived: true });

  const draft = { id: 'late', folderId: 'd1', runId: 'run-1', title: 'T', createdAt };
  assert.equal((await folders.add(me, draft)).id, held.id);

  assert.deepEqual((await folders.page(me, { limit: 10 })).threads, []);
});

function eightTimes<T>(work: (n: number) => Promise<T>): Promise<T[]> {
  return Promise.all(Array.from({ length: 8 }, (_, n) => work(n)));
}
