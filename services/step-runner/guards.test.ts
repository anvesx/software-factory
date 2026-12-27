import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Step } from '#contracts/handoff/step.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { done } from './steps.ts';
import { world } from './world.ts';

const by = { actor: 'asha@example.com', note: 'by hand' };

const held = () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = () => resolve();
  });
  let calls = 0;
  const step: Step = async () => {
    calls++;
    await gate;
    return { kind: 'done', note: 'ok' };
  };
  return { step, release: () => release(), calls: () => calls };
};

test('a run waiting for approval is not stepped until the wait is cleared', async () => {
  const w = await world('specified');
  await moveRun(w.store, w.run, { to: 'specified', waitingFor: 'plan-approval', ...by });
  await w.turn();
  assert.equal((await w.current()).state, 'specified');
  await moveRun(w.store, await w.current(), { to: 'specified', ...by });
  await w.turn();
  assert.equal((await w.current()).state, 'approved');
});

test('two ticks in a row start a slow step once, and tick does not wait for it', async () => {
  const slow = held();
  const w = await world('building', { building: slow.step });
  await w.runner.tick();
  await w.runner.tick();
  slow.release();
  await w.runner.idle();
  assert.equal(slow.calls(), 1);
  assert.equal((await w.current()).state, 'verifying');
});

test('a run stopped by a person during a step stays stopped', async () => {
  const slow = held();
  const w = await world('building', { building: slow.step });
  await w.runner.tick();
  await moveRun(w.store, w.run, { to: 'cancelled', ...by });
  slow.release();
  await w.runner.idle();
  assert.equal((await w.current()).state, 'cancelled');
});

test('a changed ticket text fails the run before the next step', async () => {
  let ran = false;
  const w = await world('checked', {
    checked: async () => {
      ran = true;
      return done();
    },
  });
  w.ticket.body = 'Delete everything';
  await w.turn();
  assert.deepEqual([(await w.current()).state, ran], ['failed', false]);
  assert.equal(w.comments.length, 1);
});
