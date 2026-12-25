import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { moveRun } from './move.ts';

const by = { actor: 'factory', note: 'test' };

test('a paused run comes back to the state it left, and nowhere else', async () => {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun({ state: 'building' }));
  const paused = await moveRun(store, run, { to: 'paused', ...by });
  await assert.rejects(moveRun(store, paused, { to: 'merging', ...by }), { name: 'IllegalMove' });
  const back = await moveRun(store, paused, { to: 'building', ...by });
  assert.equal(back.state, 'building');
  assert.equal(back.resumeState, null);
});

test('an illegal move saves nothing', async () => {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun({ state: 'specified' }));
  await assert.rejects(moveRun(store, run, { to: 'building', ...by }), { name: 'IllegalMove' });
  assert.equal((await store.get(run.id))?.version, 1);
});

test('of two people acting on the same version, the second is refused', async () => {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun({ state: 'building' }));
  await moveRun(store, run, { to: 'paused', ...by });
  await assert.rejects(moveRun(store, run, { to: 'cancelled', ...by }), { name: 'StaleRun' });
});
