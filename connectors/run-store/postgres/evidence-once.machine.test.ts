/** `addOnce`: one batch per key, all or none, against a real Postgres. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { NewRecord } from '#contracts/handoff/evidence-log.ts';
import { newRun, setUp, store, tearDown } from './run-store-rig.ts';

before(setUp);
after(tearDown);

const chat = (batchId: string): NewRecord => ({
  kind: 'plan-chat',
  body: { author: 'asha', text: 'hi', planHash: 'h', batchId },
});

test('two calls at once with one key store one set', async () => {
  const log = store.evidence(await store.create(newRun('a')));
  const results = await Promise.all([1, 2, 3].map(() => log.addOnce('k', [chat('k'), chat('k')])));
  assert.deepEqual(results.filter(Boolean).length, 1);
  assert.equal((await log.all('plan-chat')).length, 2);
});

test('another key, and another run, store their own set', async () => {
  const one = store.evidence(await store.create(newRun('b')));
  const two = store.evidence(await store.create(newRun('c')));
  assert.equal(await one.addOnce('k', [chat('k')]), true);
  assert.equal(await one.addOnce('j', [chat('j')]), true);
  assert.equal(await two.addOnce('k', [chat('k')]), true);
});

test('a failing insert leaves no row', async () => {
  const log = store.evidence(await store.create(newRun('d')));
  const bad = { kind: 'plan-chat', body: { toJSON: () => 1n } } as unknown as NewRecord;
  await assert.rejects(log.addOnce('z', [chat('z'), bad]));
  assert.deepEqual(await log.all('plan-chat'), []);
});
