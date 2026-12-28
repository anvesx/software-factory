/** Runs every folder and thread query against a real Postgres. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FolderNameTaken } from '#contracts/ports/work/folders.ts';
import { testPool } from '#packages/database/test-pool.ts';
import { postgresFolders } from './postgres-folders.ts';

const { pool } = await testPool();
const folders = postgresFolders(pool);
const me = { customerId: 'c', ownerId: 'me' };
const createdAt = '2026-03-01T12:00:00.000Z';
await pool.query(`insert into users (id, email, role, active) values
  ('me', 'me@example.com', 'requester', true), ('other', 'other@example.com', 'requester', true)`);

test('a thread is added, found, changed and listed by its owner only', async () => {
  await folders.create(me, { id: 'f1', name: 'Billing', repo: null, createdAt });
  const draft = { id: 't1', folderId: 'f1', runId: null, title: 'First', createdAt };

  await folders.add(me, draft);
  const renamed = await folders.change(me, 't1', { title: 'Renamed' });
  const listed = await folders.page(me, { folderId: 'f1', limit: 10 });
  const theirs = await folders.page({ customerId: 'c', ownerId: 'other' }, { limit: 10 });

  assert.equal(renamed?.title, 'Renamed');
  assert.deepEqual(
    listed.threads.map((thread) => thread.id),
    ['t1'],
  );
  assert.deepEqual(theirs.threads, []);
  assert.equal((await folders.list(me))[0]?.threadCount, 1);
});

test('a hand-made folder with the repository name is adopted', async () => {
  await folders.create(me, { id: 'f2', name: 'Shop', repo: null, createdAt });

  const adopted = await folders.repoFolder(me, 'shop', { id: 'f3', name: 'shop', createdAt });

  assert.equal(adopted.id, 'f2');
});

test('a second folder with a taken name is refused by name, made or renamed', async () => {
  await folders.create(me, { id: 'n1', name: 'Taken', repo: null, createdAt });
  await folders.create(me, { id: 'n2', name: 'Free', repo: null, createdAt });

  const again = folders.create(me, { id: 'n3', name: 'taken', repo: null, createdAt });

  await assert.rejects(again, FolderNameTaken);
  await assert.rejects(folders.rename(me, 'n2', 'TAKEN'), FolderNameTaken);
});
