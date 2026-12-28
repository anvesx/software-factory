/** A person's notifications against a real Postgres: own rows only, paging, counting, marking read. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testPool } from '#packages/database/test-pool.ts';
import { addNotice, addRun, addUser, NOON } from './notifications-rig.ts';
import { postgresNotifications } from './postgres-notifications.ts';

const { pool } = await testPool();
const later = new Date(NOON.getTime() + 5000);
const store = postgresNotifications({ pool, now: () => later });
const asha = await addUser(pool, 'asha@example.com');
const ben = await addUser(pool, 'ben@example.com');
await addRun(pool, 'r1');

test('a second row for one person, run and version is refused', async () => {
  await addNotice(pool, { userId: asha, runId: 'r1', version: 1 });
  await assert.rejects(addNotice(pool, { userId: asha, runId: 'r1', version: 1 }), /unique/);
  await addNotice(pool, { userId: ben, runId: 'r1', version: 1 });
});

test('people see and change only their own rows', async () => {
  const [mine] = (await store.list(asha, null, 30)).items;
  assert.equal(mine?.ticketId, 'T-r1');
  assert.equal(mine?.at, NOON.toISOString());
  assert.equal(await store.markRead(ben, mine?.id ?? ''), false, 'it is not his');
  assert.equal((await store.list(asha, null, 30)).unread, 1);
  assert.equal(await store.markRead(asha, '999999999'), false);
  const bens = (await store.list(ben, null, 30)).items[0]?.id ?? '';
  assert.equal(await store.markRead(asha, bens), false);
  assert.equal((await store.list(ben, null, 30)).unread, 1);
});

test('reading twice keeps the first time, and read-all leaves later rows', async () => {
  const ids = [];
  for (let version = 2; version < 6; version++) {
    ids.push(await addNotice(pool, { userId: asha, runId: 'r1', version }));
  }
  const [first, second, , last] = ids as [string, string, string, string];
  await store.markRead(asha, first);
  await store.markAllRead(asha, second);
  const view = await store.list(asha, null, 30);
  assert.deepEqual(view.items.map((item) => item.read).reverse(), [true, true, true, false, false]);
  assert.equal(view.unread, 2);
  assert.equal(view.items[0]?.id, last);
});

test('a 31st row gives 30 and a cursor that returns the last one', async () => {
  const many = await addUser(pool, 'many@example.com');
  for (let version = 1; version <= 31; version++) {
    await addNotice(pool, { userId: many, runId: 'r1', version });
  }
  const first = await store.list(many, null, 30);
  assert.equal(first.items.length, 30);
  const rest = await store.list(many, first.nextBefore, 30);
  assert.equal(rest.items.length, 1);
  assert.equal(rest.nextBefore, null);
});

test('unread stops counting at 1000', async () => {
  const flood = await addUser(pool, 'flood@example.com');
  await pool.query(
    `insert into notifications (user_id, run_id, version, kind, at)
     select $1, 'r1', v, 'done', now() from generate_series(1, 1500) v`,
    [flood],
  );
  assert.equal(await store.unread(flood), 1000);
});
