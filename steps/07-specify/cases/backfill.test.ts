import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, file, SOURCE, setup, visibleAnswer } from '../fixtures.ts';

const ROUNDED = 'export const total = (a, b) => Math.round((a + b) * 100) / 100;\n';
const copy = (content: string) => answer('ignored', [{ path: 'src/total.mjs', content }]);
const backfill = (answers: string[]) => setup(answers, { type: 'test-backfill' }, ROUNDED);

test('backfill keeps passing tests and the broken copies that fail them', async () => {
  const { run, context } = await backfill([visibleAnswer(), copy(SOURCE)]);
  assert.equal((await run()).kind, 'done');
  const hidden = await context.evidence.latest('hidden-tests');
  assert.deepEqual(hidden?.files, [{ path: 'src/total.mjs', content: SOURCE }]);
  assert.deepEqual(hidden?.names, ['rounds']);
});

test('backfill tests that pass against every broken copy are refused', async () => {
  const same = copy(`${ROUNDED}// no real change\n`);
  const { run, agent, context } = await backfill([visibleAnswer(), same, same, same]);
  const result = await run();
  assert.match(result.kind === 'failed' ? result.reason : '', /breaks no test$/);
  assert.doesNotMatch(agent.tasks[3]?.prompt ?? '', /rounds/);
  assert.equal(await context.evidence.latest('hidden-tests'), null);
});

test('a copy that does not load breaks nothing', async () => {
  const syntax = copy('export const total = (');
  const { run } = await backfill([visibleAnswer(), syntax, syntax, syntax]);
  assert.equal((await run()).kind, 'failed');
});

test('a backfill set with one failing test is refused', async () => {
  const files = [file('src/a.test.mjs', 'rounds', '0.3'), file('src/b.test.mjs', 'wrong', '1')];
  const mixed = answer(['rounds', 'wrong'], files);
  const result = await (await backfill([mixed, mixed, mixed])).run();
  assert.match(
    result.kind === 'failed' ? result.reason : '',
    /Every test must be reported as passed\. Got wrong: failed$/,
  );
});
