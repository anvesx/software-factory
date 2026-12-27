/** A person reads the whole plan in the side panel, and finds the same plan with the ticket. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { browserFactory } from '../rig/factory.ts';
import { flows, press, sees } from '../rig/look.ts';

const PLAN = ['Add wave()', 'Anything else', 'greet.mjs has no wave', 'so other files can call it'];

async function untilWritten(file: string): Promise<string> {
  for (let tries = 0; tries < 100; tries += 1) {
    const text = await readFile(file, 'utf8').catch(() => '');
    if (text) return text;
    await sleep(100);
  }
  throw new Error(`${path.basename(file)} was never written`);
}

test('the plan is read end to end, before and after the approval', async (t) => {
  const factory = await browserFactory(t);
  await factory.planned();
  const { page, errors } = await factory.open('approver');
  await sees(page, 'The plan for V1-900 is ready');
  await press(page, 'Read the whole plan');
  const panel = page.locator('#panel');
  const seen = async () => (await panel.innerText()).replace(/\s+/g, ' ');
  await panel.getByText('wave.test.mjs').first().waitFor();
  for (const part of [...PLAN, 'test/wave.test.mjs']) {
    assert.ok((await seen()).includes(part), part);
  }
  assert.equal(await flows(page, '#panel .steps li'), true);
  assert.equal(await panel.evaluate((one) => one.scrollWidth <= one.clientWidth), true);

  await page.locator('#panel [data-do="close"]').first().click();
  await press(page, 'Approve the plan');
  await press(page, 'Plan');
  await panel.getByText('greet.mjs has no wave').waitFor();
  assert.deepEqual(errors, []);
});

test('the plan is a file beside the notes of its ticket', async (t) => {
  const factory = await browserFactory(t);
  await factory.planned();
  const notes = path.join(factory.made.settings.dataDir, 'notes');
  const note = JSON.parse(await untilWritten(path.join(notes, 'V1-900.jsonl')));
  assert.equal(note.file, 'V1-900-plan.md');
  const text = await readFile(path.join(notes, note.file), 'utf8');
  for (const part of PLAN) assert.ok(text.includes(part), part);
  assert.doesNotMatch(text, /wave-hidden/);
});
