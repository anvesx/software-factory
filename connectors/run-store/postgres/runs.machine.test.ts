/** Runs and their events, against a real Postgres. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { RunExists, StaleRun } from '#contracts/ports/run-store.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { postgresRunStore } from './postgres-run-store.ts';

let database: Awaited<ReturnType<typeof testDatabase>>;
let pool: Awaited<ReturnType<typeof database.open>>;
let store: ReturnType<typeof postgresRunStore>;
before(async () => {
  database = await testDatabase();
  pool = await database.open();
  store = postgresRunStore({ pool, now: database.now });
});
after(async () => {
  await pool?.end();
  await database?.drop();
});

const newRun = (id: string, ticketId = id, customerId = 'devx') => {
  const { version: _, updatedAt: __, ...run } = sampleRun({ id, ticketId, customerId });
  return run;
};
const planned = { state: 'planned', resumeState: null, waitingFor: null, attempt: 1 } as const;

test('a new run reads back the same, also after the migration is applied again', async () => {
  const created = await store.create(newRun('a'));
  assert.deepEqual(created, { ...newRun('a'), version: 1, updatedAt: '2026-01-01T00:00:00.000Z' });
  const again = await database.open();
  const reopened = postgresRunStore({ pool: again, now: database.now });
  assert.deepEqual(await reopened.get('a'), created);
  await again.end();
  assert.equal(await store.get('missing'), null);
});

test('of two saves from one version, one wins and one event is added', async () => {
  const run = await store.create(newRun('b'));
  const results = await Promise.allSettled([
    store.save(run, planned, 'factory', 'first'),
    store.save(run, planned, 'factory', 'second'),
  ]);
  const winner = results.find((result) => result.status === 'fulfilled');
  const loser = results.find((result) => result.status === 'rejected');
  assert.equal(winner?.value.version, 2);
  assert.ok(loser?.reason instanceof StaleRun);
  assert.deepEqual(await store.get('b'), winner.value);
  assert.equal((await store.events('b')).length, 2);
});

test('a ticket has one unfinished run until that run closes', async () => {
  const run = await store.create(newRun('c', 'T-1'));
  await assert.rejects(store.create(newRun('d', 'T-1')), RunExists);
  assert.equal(await store.get('d'), null);
  assert.deepEqual(await store.events('d'), []);
  await store.save(run, { ...planned, state: 'closed' }, 'factory', 'done');
  assert.equal((await store.create(newRun('d', 'T-1'))).version, 1);
});

test('events come back in order with actor, state and note', async () => {
  const run = await store.create(newRun('e'));
  await store.save(run, planned, 'asha@example.com', "it's planned");
  const events = await store.events('e');
  assert.deepEqual(
    events.map(({ version, from, to, actor, note }) => [version, from, to, actor, note]),
    [
      [1, null, 'received', 'factory', 'Run opened'],
      [2, 'received', 'planned', 'asha@example.com', "it's planned"],
    ],
  );
  assert.equal(events[1]?.customerId, 'devx');
  assert.equal(events[1]?.at, (await store.get('e'))?.updatedAt);
});

test("one customer's list never shows another's run", async () => {
  const theirs = await store.create(newRun('f', 'T-2', 'other'));
  // The same ticket id under another customer is a different ticket.
  await store.create(newRun('g', 'T-2', 'devx'));
  assert.deepEqual(await store.list('other'), [theirs]);
  assert.ok((await store.list('devx')).every((run) => run.customerId === 'devx'));
});
