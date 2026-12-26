import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedFiles, factsOf } from './facts.ts';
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
  assert.deepEqual(changedFiles(diff), ['greet.mjs']);
  const run = detail({ diff });
  const all = toConsoleRuns([run], run, stages);
  assert.equal(factsOf(all[0], all).lines, 3);
});

test('before there is a diff, the files are the ones the plan names', () => {
  const run = detail({ plan: { summary: 's', steps: ['a', 'b'], paths: ['x.ts', 'y.ts'] } });
  const all = toConsoleRuns([run], run, stages);
  const facts = factsOf(all[0], all);
  assert.deepEqual([facts.steps, facts.files], [2, ['x.ts', 'y.ts']]);
  assert.deepEqual(facts.changed, [], 'a plan has not changed anything');
});

test('with no run there is nothing to claim', () => {
  const facts = factsOf(undefined, []);
  assert.deepEqual([facts.steps, facts.files, facts.checks], [0, [], []]);
});
