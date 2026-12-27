/** Nothing a person typed to the factory is lost, whatever the factory does with it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { browserFactory } from '../rig/factory.ts';
import { everything, press, sees } from '../rig/look.ts';

/** An agent that finds the ticket too vague, so the run waits for an answer. */
function unsure(): ReturnType<typeof fakeAgent> {
  const usual = fakeAgent();
  return {
    async ask(task) {
      if (!task.prompt.includes('Judge whether')) return usual.ask(task);
      const vague = { verdict: 'too-vague', questions: ['What should wave() say?'] };
      return { text: JSON.stringify(vague), worker: task.worker, tookMs: 1 };
    },
  };
}

test('a refused answer stays in the bar to be sent again', { timeout: 120_000 }, async (t) => {
  const factory = await browserFactory(t, unsure());
  const { page, close } = await factory.open('owner');
  await press(page, /^Start V1-900/);
  await sees(page, 'What should wave() say?');
  assert.doesNotMatch(await everything(page), /\u2060/);
  await page.route('**/answer', (route) =>
    route.fulfill({ status: 409, json: { error: 'Someone answered first.' } }),
  );
  await page.locator('#cin').fill('It says wave.');
  await page.keyboard.press('Enter');
  await sees(page, 'Someone answered first.');
  await page.waitForTimeout(2500);
  assert.equal(await page.locator('#cin').inputValue(), 'It says wave.');
  await close();
});

test('words typed before the build are kept for the builder', { timeout: 120_000 }, async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page, close } = await factory.open('owner');
  await sees(page, 'The plan for V1-900 is ready');
  await page.locator('#cin').fill('It says wave.');
  await page.keyboard.press('Enter');
  await sees(page, 'The builder reads it when it starts');
  assert.equal(await page.locator('#cin').inputValue(), '');
  const kept = await factory.api.get(`/api/runs/${run.id}`);
  assert.match(JSON.stringify(kept), /It says wave\./);
  await close();
});

test('words typed at a stopped run stay in the bar', { timeout: 120_000 }, async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page, close } = await factory.open('owner');
  await sees(page, 'The plan for V1-900 is ready');
  await factory.api.post(`/api/runs/${run.id}/stop`, {});
  await page.waitForTimeout(2500);
  const sent: string[] = [];
  page.on('request', (one) => one.method() === 'POST' && sent.push(one.url()));
  await page.locator('#cin').fill('It says wave.');
  await page.keyboard.press('Enter');
  await sees(page, 'so nothing was sent');
  assert.equal(await page.locator('#cin').inputValue(), 'It says wave.');
  assert.deepEqual(sent, []);
  await close();
});
