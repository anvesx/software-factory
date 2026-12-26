/** A server that fails is said out loud, and nothing a person typed is lost. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeAgent } from '../fake-agent.ts';
import { browserFactory } from './factory.ts';
import { everything, press, sees } from './look.ts';

test('a server that cannot say who this is shows a message, then the page', async (t) => {
  const factory = await browserFactory(t);
  const { page, close } = await factory.open('viewer');
  let failures = 0;
  await page.route('**/api/session', (route) =>
    failures++ < 1 ? route.fulfill({ status: 500, json: { error: 'down' } }) : route.continue(),
  );
  await page.reload();
  await sees(page, 'The factory is not answering.');
  await sees(page, 'No runs yet');
  assert.equal(await page.locator('#offline').count(), 0);
  await close();
});

test('a refused answer stays in the bar to be sent again', { timeout: 120_000 }, async (t) => {
  const usual = fakeAgent();
  const factory = await browserFactory(t, {
    async ask(task) {
      if (!task.prompt.includes('Judge whether')) return usual.ask(task);
      const vague = { verdict: 'too-vague', questions: ['What should wave() say?'] };
      return { text: JSON.stringify(vague), worker: task.worker, tookMs: 1 };
    },
  });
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
