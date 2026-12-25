/** A sized run goes only when this machine has a free place, and older runs go first. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Run } from '#contracts/handoff/run.ts';
import { sampleContext, sampleRun } from '#packages/test-kit/samples.ts';
import { queueStep } from './queue.ts';

const sized = (id: string, updatedAt = '2026-01-02T00:00:00.000Z') =>
  sampleRun({ id, state: 'sized', updatedAt });

function step(run: Run, others: Run[], limit = 1) {
  const listRuns = async () => [run, ...others];
  return queueStep({ listRuns, limit })(sampleContext({ run }));
}

test('with limit 1 and no other run it goes', async () => {
  assert.equal((await step(sized('a'), [])).kind, 'done');
});

test('with limit 1 and one building run it waits', async () => {
  const result = await step(sized('a'), [sampleRun({ id: 'b', state: 'building' })]);
  assert.deepEqual(result, { kind: 'wait', waitingFor: 'slot', note: 'Runs ahead: 1' });
});

test('a run waiting for approval takes no place', async () => {
  const others = [
    sampleRun({ id: 'b', state: 'specified', waitingFor: 'plan-approval' }),
    sampleRun({ id: 'c', state: 'in-review', waitingFor: 'merge-approval' }),
  ];
  assert.equal((await step(sized('a'), others)).kind, 'done');
});

test('of two waiting runs the older goes, and with the same time the smaller id', async () => {
  const early = sized('z', '2026-01-01T00:00:00.000Z');
  const late = sized('a');
  assert.equal((await step(early, [late])).kind, 'done');
  assert.equal((await step(late, [early])).kind, 'wait');
  assert.equal((await step(sized('a'), [sized('b')])).kind, 'done');
  assert.equal((await step(sized('b'), [sized('a')])).kind, 'wait');
});

test('finished and paused runs take no place', async () => {
  const states = ['closed', 'failed', 'cancelled', 'paused'] as const;
  const others = states.map((state) => sampleRun({ id: state, state }));
  assert.equal((await step(sized('a'), others)).kind, 'done');
});

test('with 5 waiting runs and limit 2, exactly the 2 oldest go', async () => {
  const runs = ['e', 'd', 'c', 'b', 'a'].map((id) => sized(id));
  const going: string[] = [];
  for (const run of runs) {
    const others = runs.filter((other) => other !== run);
    if ((await step(run, others, 2)).kind === 'done') going.push(run.id);
  }
  assert.deepEqual(going, ['b', 'a']);
});

test('a limit below 1 is refused when the step is made', () => {
  for (const limit of [0, -1, Number.NaN]) {
    assert.throws(() => queueStep({ listRuns: async () => [], limit }), { name: 'BadLimit' });
  }
});
