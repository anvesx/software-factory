/** The goal and the cause go with the plan, so a person can judge it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { person, setup } from './setup.ts';

async function started() {
  const app = setup();
  await app.call('POST /api/runs', person('requester'), {}, { value: 'V1-900' });
  const run = await app.store.get('run-1');
  assert.ok(run);
  const see = async () =>
    (await app.call<RunDetail>('GET /api/runs/:id', person('viewer'), { id: 'run-1' })).background;
  return { evidence: app.store.evidence(run), see };
}

test('has no background until the factory found the cause', async () => {
  const { evidence, see } = await started();
  assert.equal(await see(), null);
  await evidence.add('intent', { goal: 'Wave', outOfScope: ['Bow'] });
  assert.equal(await see(), null);
});

test('shows the goal, what is left out and the cause', async () => {
  const { evidence, see } = await started();
  await evidence.add('intent', { goal: 'Wave', outOfScope: ['Bow'] });
  await evidence.add('diagnosis', { base: 'abc', cause: 'No wave', files: ['greet.mjs'] });
  assert.deepEqual(await see(), { goal: 'Wave', outOfScope: ['Bow'], cause: 'No wave' });
});
