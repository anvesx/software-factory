/** Runs every message query against a real Postgres. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testPool } from '#packages/database/test-pool.ts';
import { postgresMessages } from './postgres.ts';

const { pool } = await testPool();
const messages = postgresMessages(pool);
const at = '2026-03-01T12:00:00.000Z';
await pool.query(`insert into users (id, email, role, active) values
  ('me', 'me@example.com', 'requester', true)`);
await pool.query(
  `insert into folders (id, customer_id, owner_id, name, created_at) values ('f1', 'c', 'me', 'Billing', $1)`,
  [at],
);
await pool.query(
  `insert into threads (id, customer_id, owner_id, folder_id, title, created_at) values ('t1', 'c', 'me', 'f1', 'First', $1)`,
  [at],
);

test('messages are added once, read back in order and counted', async () => {
  const draft = { customerId: 'c', threadId: 't1', author: 'me', from: 'person' as const };
  const rest = { about: null, sentAs: null, at };

  await messages.add({ ...draft, ...rest, id: 'm1', clientId: 'k1', text: 'one' });
  await messages.add({ ...draft, ...rest, id: 'm1-again', clientId: 'k1', text: 'one' });
  await messages.add({ ...draft, ...rest, id: 'm2', clientId: 'k2', text: 'two' });

  const all = await messages.latest('c', 't1', { limit: 50 });
  const one = await messages.find('c', 't1', 'k1');
  const elsewhere = await messages.find('other', 't1', 'k1');
  const newer = await messages.latest('c', 't1', { after: 1, limit: 50 });
  assert.deepEqual(
    all.map((message) => message.text),
    ['one', 'two'],
  );
  assert.deepEqual(
    newer.map((message) => message.text),
    ['two'],
  );
  assert.deepEqual(
    all.map((message) => message.seq),
    [1, 2],
  );
  assert.deepEqual([one, elsewhere], [all[0], null]);
  assert.equal(await messages.countSince('c', 't1', 'me', new Date(at)), 2);
});
