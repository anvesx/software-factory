/** A person writes to the builder while it works, and sees that it was read. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Agent, LiveNotes } from '#contracts/ports/agent.ts';
import { fakeAgent } from '../fake-agent.ts';
import { browserFactory } from './factory.ts';
import { press, sees } from './look.ts';

const NOTE = 'Keep the greeting on one line.';

async function firstNote(notes: LiveNotes) {
  for (;;) {
    const waiting = await notes.waiting();
    if (waiting.length > 0) return waiting;
    await sleep(100);
  }
}

/** A builder that works until a person writes to it, as a slow real one would. */
function waitsForNote(heard: string[], started: () => void): Agent {
  const usual = fakeAgent();
  return {
    async ask(task) {
      if (task.notes && task.prompt.startsWith('Your one job')) {
        started();
        const notes = await firstNote(task.notes);
        heard.push(...notes.map((note) => note.text));
        await task.notes.wereRead(notes.map((note) => note.id));
      }
      return usual.ask(task);
    },
  };
}

test('a note reaches the builder while it works', { timeout: 300_000 }, async (t) => {
  const heard: string[] = [];
  const working = Promise.withResolvers<void>();
  const factory = await browserFactory(t, waitsForNote(heard, working.resolve));
  const { id } = await factory.planned();
  const { page, errors, close } = await factory.open('approver', 'steer');
  await press(page, 'Approve the plan');
  await working.promise;
  await sees(page, 'Build room prepared');

  await page.locator('#cin').fill(NOTE);
  await page.locator('#cin').press('Enter');
  await sees(page, 'The builder is told now.');
  await sees(page, new RegExp(`${NOTE}.*\\(read\\)`));
  assert.deepEqual(heard, [NOTE]);
  await factory.api.until(id, (run) => run.stage === 'gate-merge');
  assert.deepEqual(errors, []);
  await close();
});
