// A person's answer to the questions a step asked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { world } from './setup.ts';

const asking = { state: 'needs-input', resumeState: 'checked', waitingFor: 'answer' } as const;

test('an answer moves the run back to the state it came from', async () => {
  const { call, now, evidence } = await world(asking);
  await call('answer', 'asha@example.com', { text: 'Use cents' });
  assert.deepEqual(await evidence.latest('answer'), {
    author: 'asha@example.com',
    text: 'Use cents',
  });
  assert.equal((await now()).state, 'checked');
  assert.equal((await now()).waitingFor, null);
});

test('an empty or too long answer is refused', async () => {
  const { call, evidence } = await world(asking);
  for (const text of ['', ' ', 'x'.repeat(4001)]) {
    await assert.rejects(call('answer', 'ben@example.com', { text }), BadRequest);
  }
  assert.equal(await evidence.latest('answer'), null);
  await call('answer', 'ben@example.com', { text: 'x'.repeat(4000) });
});

test('an answer to a run that asked nothing is refused', async () => {
  const { call } = await world({ state: 'building' });
  await assert.rejects(call('answer', 'ben@example.com', { text: 'hi' }), BadRequest);
});
