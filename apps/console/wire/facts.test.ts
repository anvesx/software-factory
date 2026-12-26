import assert from 'node:assert/strict';
import { test } from 'node:test';
import { factsOf } from './facts.ts';
import { toConsoleRuns } from './runs.ts';
import { detail, stages } from './sample.ts';

const diff = [
  'diff --git a/greet.mjs b/greet.mjs',
  '--- a/greet.mjs',
  '+++ b/greet.mjs',
  '@@ -1 +1,2 @@',
  '-old',
  '+new',
  '+++count;',
  ' same',
].join('\n');

test('changed files and lines come from the diff', () => {
  const run = detail({ diff });
  const all = toConsoleRuns([run], run, stages);
  const facts = factsOf(all[0], all);
  assert.deepEqual([facts.changed, facts.lines], [['greet.mjs'], 3]);
});

test('before there is a diff, the files are the ones the plan names', () => {
  const run = detail({ plan: { summary: 's', steps: ['a', 'b'], paths: ['x.ts', 'y.ts'] } });
  const all = toConsoleRuns([run], run, stages);
  const facts = factsOf(all[0], all);
  assert.deepEqual([facts.steps, facts.files], [2, ['x.ts', 'y.ts']]);
  assert.deepEqual(facts.changed, [], 'a plan has not changed anything');
});

test('who paused the run is read from its last event', () => {
  const pausedBy = (actor: string, status: 'paused' | 'working' = 'paused') => {
    const last = { at: '2026-01-01T00:00:00.000Z', actor, stage: 'build' as const, note: 'broke' };
    const run = detail({ status, history: [last] });
    const all = toConsoleRuns([run], run, stages);
    return factsOf(all[0], all).pausedByFactory;
  };
  assert.deepEqual([pausedBy('factory'), pausedBy('ana')], [true, false]);
  assert.equal(pausedBy('factory', 'working'), false);
});

test('failed runs are counted over the whole list, not only the open one', () => {
  const failed = detail({ id: 'broken', status: 'failed' });
  const fine = detail({ id: 'fine', status: 'working', waitingFor: null });
  const all = toConsoleRuns([failed, fine], failed, stages);
  const idOf = (status: string) =>
    all.filter((one) => one.summary.status === status).map((one) => one.id);
  const open = all.find((one) => one.summary.status === 'failed');
  const facts = factsOf(open, all);
  assert.deepEqual([facts.failed, facts.failedIds], [true, idOf('failed')]);
  assert.equal(facts.failedIds.length, 1);
  assert.deepEqual(facts.questionIds, []);
});

test('with no run there is nothing to claim', () => {
  const facts = factsOf(undefined, []);
  assert.deepEqual([facts.steps, facts.files, facts.checks], [0, [], []]);
  assert.equal(facts.pausedByFactory, false);
});
