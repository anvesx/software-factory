import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer } from './steps.ts';
import { world } from './world.ts';

test('waiting is saved once, not on every tick', async () => {
  const w = await world('queued', {
    queued: answer({ kind: 'wait', waitingFor: 'slot', note: 'full' }),
  });
  await w.turn();
  await w.turn();
  assert.equal((await w.current()).waitingFor, 'slot');
  assert.equal((await w.current()).version, 2);
});

test('questions put the run in needs-input, one per line', async () => {
  const w = await world('checked', {
    checked: answer({ kind: 'needs-decision', questions: ['Which?', 'When?'] }),
  });
  await w.turn();
  const run = await w.current();
  assert.deepEqual(
    [run.state, run.resumeState, run.waitingFor],
    ['needs-input', 'checked', 'answer'],
  );
  assert.equal((await w.store.events(run.id)).at(-1)?.note, 'Which?\nWhen?');
});

test('missing access pauses the run with what is needed', async () => {
  const w = await world('building', {
    building: answer({ kind: 'needs-access', what: 'a token' }),
  });
  await w.turn();
  assert.equal((await w.current()).state, 'paused');
  assert.equal((await w.store.events(w.run.id)).at(-1)?.note, 'a token');
});

test('a failure with nowhere to go fails the run and tells the ticket', async () => {
  const w = await world('sized', { sized: answer({ kind: 'failed', reason: 'too big' }) });
  await w.turn();
  assert.equal((await w.current()).state, 'failed');
  assert.deepEqual(w.comments, ['factory: too big']);
});

const retry = answer({ kind: 'failed', reason: 'red', sendBackTo: 'building' });

test('a failure sent back to building counts one more attempt', async () => {
  const w = await world('verifying', { verifying: retry }, 1);
  await w.turn();
  const run = await w.current();
  assert.deepEqual([run.state, run.attempt], ['building', 2]);
});

test('attempt 4 with a limit of 3 fails the run', async () => {
  const w = await world('verifying', { verifying: retry }, 3);
  await w.turn();
  assert.equal((await w.current()).state, 'failed');
  assert.equal(w.comments.length, 1);
});
