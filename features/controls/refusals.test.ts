import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './setup.ts';

test('a run in needs-input is not paused, because the map forbids it', async () => {
  const { store, post } = await setup({ state: 'needs-input', resumeState: 'checked' });
  await assert.rejects(post('pause'), { name: 'IllegalMove' });
  await assert.rejects(post('resume'), { name: 'IllegalMove' });
  assert.equal((await store.get('run-1'))?.version, 1);
});

test('resuming a run that is not paused is refused', async () => {
  const { store, post } = await setup();
  await assert.rejects(post('resume'), { name: 'IllegalMove' });
  assert.equal((await store.get('run-1'))?.version, 1);
});

test('pausing a paused run is refused', async () => {
  const { post } = await setup();
  await post('pause');
  await assert.rejects(post('pause'), { name: 'IllegalMove' });
});

test('a stopped run cannot be resumed, paused or stopped again', async () => {
  const { store, post } = await setup({ state: 'paused', resumeState: 'building' });
  await post('stop');
  for (const name of ['resume', 'pause', 'stop']) {
    await assert.rejects(post(name), { name: 'IllegalMove' }, name);
  }
  const run = await store.get('run-1');
  assert.deepEqual([run?.state, run?.version], ['cancelled', 2]);
});

test('a missing run and another customer run are not found', async () => {
  const { store, post } = await setup({ customerId: 'other' });
  await assert.rejects(post('stop'), { name: 'NotFound' });
  await assert.rejects(post('stop', {}, 'run-2'), { name: 'NotFound' });
  assert.equal((await store.get('run-1'))?.version, 1);
});

test('text over 500 characters or not a string is refused', async () => {
  const { store, post } = await setup();
  await assert.rejects(post('stop', { text: 'x'.repeat(501) }), { name: 'BadRequest' });
  await assert.rejects(post('stop', { text: 7 }), { name: 'BadRequest' });
  assert.equal((await store.get('run-1'))?.version, 1);
  await post('stop', { text: 'x'.repeat(500) });
});
