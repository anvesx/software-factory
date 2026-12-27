/** A person writes to the builder while it works, and sees that it was read. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Agent, LiveNotes } from '#contracts/ports/work/agent.ts';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { browserFactory } from '../rig/factory.ts';
import { press, sees } from '../rig/look.ts';

const NOTE = 'Keep the greeting on one line.';

/** A builder that reads one note, then works on until `mayFinish`, as a slow real one would. */
function waitsForNote(heard: string[], started: () => void, mayFinish: Promise<void>): Agent {
  const usual = fakeAgent();
  return {
    async ask(task) {
      if (task.notes && task.prompt.startsWith('Your one job')) {
        started();
        const notes = await firstNote(task.notes);
        heard.push(...notes.map((note) => note.text));
        await task.notes.wereRead(notes.map((note) => note.id));
        await mayFinish;
      }
      return usual.ask(task);
    },
  };
}

async function firstNote(notes: LiveNotes) {
  for (;;) {
    const waiting = await notes.waiting();
    if (waiting.length > 0) return waiting;
    await sleep(100);
  }
}

test('a note reaches the builder while it works', { timeout: 300_000 }, async (t) => {
  const heard: string[] = [];
  const working = Promise.withResolvers<void>();
  const seen = Promise.withResolvers<void>();
  const builder = waitsForNote(heard, working.resolve, seen.promise);
  const factory = await browserFactory(t, builder);
  const { id } = await factory.planned();
  const { page, errors, close } = await factory.open('approver', 'steer');
  await press(page, 'Approve the plan');
  await working.promise;
  await sees(page, 'Build room prepared');

  await page.locator('#cin').fill(NOTE);
  await page.locator('#cin').press('Enter');
  await sees(page, 'The builder is told now.');
  await sees(page, new RegExp(`${NOTE}.*\\(read\\)`));
  seen.resolve();
  assert.deepEqual(heard, [NOTE]);
  await factory.api.until(id, (run) => run.stage === 'gate-merge');
  assert.deepEqual(errors, []);
  await close();
});
