import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unguard } from '../sign-in/guard.ts';
import { toConsoleRuns } from './runs.ts';
import { at, detail, seconds, stages, summary } from './sample.ts';

test('a run is shown by its ticket id and keeps the server id for calls', () => {
  const [run] = toConsoleRuns([summary()], null, stages);
  assert.equal(run?.id, 'V1-900');
  assert.equal(run?.serverId, 'aaaa11112222');
});

test('when a ticket ran twice, the newest keeps the plain id and the ids stay unique', () => {
  const old = summary({ updatedAt: at(1) });
  const again = summary({ id: 'bbbb33334444', updatedAt: at(9) });
  const ids = toConsoleRuns([old, again], null, stages).map((run) => run.id);
  assert.deepEqual(ids, ['V1-900-aaaa', 'V1-900']);
});

test('the plan, branch text and start time come from the detail', () => {
  const plan = { summary: 'Add wave()', steps: ['Export wave'], paths: ['greet.mjs'] };
  const [run] = toConsoleRuns([summary()], detail({ plan }), stages);
  assert.deepEqual(run?.plan.map(unguard), ['Export wave']);
  assert.equal(unguard(run?.vars.symptom ?? ''), 'Add wave()');
  assert.equal(run?.start, seconds(0));
});

test('without a detail the page still has the words it needs', () => {
  const [run] = toConsoleRuns([summary({ title: '' })], null, stages);
  assert.equal(unguard(run?.vars.symptom ?? ''), 'V1-900');
  assert.equal(run?.pr, 'not opened');
});

test('a failed or stopped run counts as stopped, a finished one does not', () => {
  const stopped = (status: 'failed' | 'stopped' | 'done') =>
    toConsoleRuns([summary({ status })], null, stages)[0]?.stopped;
  assert.deepEqual([stopped('failed'), stopped('stopped'), stopped('done')], [true, true, false]);
});

test('a run that moved on after the list was read is shown as its newer detail says', () => {
  const asked = detail({ status: 'waiting', waitingFor: 'answer', version: 5 });
  const other = summary({ id: 'bbbb33334444', ticketId: 'V1-901' });
  const [run, second] = toConsoleRuns([summary({ version: 4 }), other], asked, stages);
  assert.deepEqual([run?.summary.waitingFor, run?.summary.version], ['answer', 5]);
  assert.equal(second?.summary.waitingFor, null, 'other runs keep what the list said');
});
