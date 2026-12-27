import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { toConsoleRuns } from '../../runs/runs.ts';
import { at, detail, seconds, stages } from '../../runs/sample.ts';
import type { ConsoleRun } from '../../words/types.ts';
import { stageRows, stateOf } from './state.ts';

function made(over: Partial<RunDetail>): ConsoleRun {
  const one = detail(over);
  const [run] = toConsoleRuns([one], one, stages);
  assert.ok(run);
  return run;
}

test('a working run counts up from when its stage started', () => {
  const state = stateOf(made({}), seconds(2) + 30, stages);
  assert.deepEqual([state.stage, state.status, state.elapsed], ['plan', 'working', 30]);
  assert.equal(state.agents, 1);
  assert.deepEqual(
    state.hist.map((past) => past.stage),
    ['intake', 'spec'],
  );
});

test('time left is the rest of this stage and the usual time of the ones after it', () => {
  // 30 s of plan, then build, verify, review and merge at 60 s each.
  assert.equal(stateOf(made({}), seconds(2) + 30, stages).remaining, 270);
});

test('a paused run stops its clock at the time the server counted', () => {
  const state = stateOf(made({ status: 'paused' }), seconds(50), stages);
  assert.deepEqual([state.status, state.elapsed, state.agents], ['paused', 60, 0]);
});

test('a clock behind the server never shows a negative time', () => {
  assert.equal(stateOf(made({}), seconds(0), stages).elapsed, 0);
});

test('failed reads as stopped and done as watch', () => {
  const status = (over: Partial<RunDetail>) => stateOf(made(over), seconds(9), stages).status;
  assert.equal(status({ status: 'failed' }), 'stopped');
  assert.equal(status({ status: 'done', stage: 'watch' }), 'watch');
});

test('a run sent back to Build shows Verify as failed and Build on its second try', () => {
  const run = made({ stage: 'build' });
  const view = (id: string) => run.detail?.stages.find((stage) => stage.id === id);
  Object.assign(view('build') ?? {}, { tries: 2 });
  Object.assign(view('verify') ?? {}, { tries: 1, seconds: 12, startedAt: at(5) });
  const state = stateOf(run, seconds(6), stages);
  assert.deepEqual([state.sentBack, state.attempt, state.hist.at(-1)?.stage], [true, 2, 'verify']);
  const rows = stageRows(run, state, stages);
  assert.deepEqual(rows[5], { id: 'verify', state: 'done', time: 12, failed: true, tries: 1 });
  assert.deepEqual([rows[4]?.state, rows[4]?.tries], ['active', 2]);
  assert.equal(rows[6]?.state, 'todo');
});
