import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunEvent } from '#contracts/events/run-event.ts';
import type { AnyState } from '#contracts/run-states/states.ts';
import { RUN_STATES, SIDE_EXITS } from '#contracts/run-states/states.ts';
import { stageViews, withStages } from './timeline.ts';

const events = (...moves: [AnyState, number][]): RunEvent[] =>
  moves.map(([to, second], i) => ({
    runId: 'r',
    customerId: 'devx',
    version: i + 1,
    at: new Date(second * 1000).toISOString(),
    from: moves[i - 1]?.[0] ?? null,
    to,
    actor: 'factory',
    note: '',
  }));

test('every state maps to a stage', () => {
  const run = withStages(events(...RUN_STATES.map((s): [AnyState, number] => [s, 0])));
  assert.deepEqual(
    run.map((m) => m.stage),
    ['intake', 'intake', 'intake', 'intake', 'spec', 'plan', 'spec', 'gate-plan'].concat([
      'build',
      'build',
      'verify',
      'review',
      'review',
      'merge',
      'watch',
      'watch',
    ]),
  );
  for (const exit of SIDE_EXITS) {
    assert.equal(withStages(events(['building', 0], [exit, 1])).at(-1)?.stage, 'build');
  }
});

test('the wait for a merge approval is its own stage, and time adds up per stage', () => {
  const views = stageViews(
    withStages(
      events(
        ['verifying', 0],
        ['in-review', 10],
        ['in-review', 40],
        ['paused', 50],
        ['in-review', 90],
      ),
    ),
  );
  const of = (id: string) => views.find((v) => v.id === id);
  assert.deepEqual([of('verify')?.seconds, of('review')?.seconds], [10, 30]);
  assert.deepEqual(
    [of('gate-merge')?.state, of('gate-merge')?.tries, of('gate-merge')?.seconds],
    ['active', 1, 50],
  );
  assert.equal(of('review')?.startedAt, new Date(10_000).toISOString());
  assert.equal(of('merge')?.startedAt, null);
});

test('a closed run has no active stage', () => {
  const views = stageViews(withStages(events(['trial', 0], ['closed', 5])));
  assert.deepEqual(
    views.filter((v) => v.state === 'active'),
    [],
  );
  assert.equal(views.find((v) => v.id === 'watch')?.state, 'done');
});
