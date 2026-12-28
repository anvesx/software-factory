/** Runs and their events, against a real Postgres. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { StaleRun } from '#contracts/ports/work/run-store.ts';
import { postgresRunStore } from './postgres-run-store.ts';
import { database, newRun, planned, setUp, store, tearDown } from './run-store-rig.ts';

before(setUp);
after(tearDown);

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
