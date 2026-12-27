/** What a person can do to a run on the way to a merge. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Agent } from '#contracts/ports/work/agent.ts';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { browserFactory } from '../rig/factory.ts';
import { press, sees } from '../rig/look.ts';

const NOTE = 'Name the new function wave.';

/** A planner that changes its plan once it is given the note, as a real one would. */
function listens(): Agent {
  const usual = fakeAgent();
  return {
    async ask(task) {
      const answer = await usual.ask(task);
      if (!task.prompt.includes(NOTE)) return answer;
      return {
        ...answer,
        text: answer.text.replace('next to `greet`', 'as a named function'),
      };
    },
  };
}

test('pause, resume, send back and stop reach the run', { timeout: 300_000 }, async (t) => {
  const factory = await browserFactory(t, listens());
  const waiting = (id: string) =>
    factory.api.until(id, (run) => run.waitingFor === 'plan-approval');
  const { id } = await factory.planned();
  const { page, errors, close } = await factory.open('approver', 'controls');

  await press(page, 'Pause');
  await sees(page, /is paused/);
  await press(page, 'Resume');
  await sees(page, /is running again/);
  await waiting(id);

  await press(page, 'Send back with a note');
  await page.locator('#note').fill(NOTE);
  await press(page, /^Send/);
  await sees(page, 'as a named function');
  await waiting(id);

  await press(page, 'Stop');
  await press(page, 'Stop the run');
  await factory.api.until(id, (run) => run.status === 'stopped');
  await sees(page, /stopped/i);
  assert.deepEqual(errors, []);
  await close();
});
