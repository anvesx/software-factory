/** The four screens tell only what is true, and only to people who are signed in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { browserFactory } from '../rig/factory.ts';
import { DEMO, everything, press, sees } from '../rig/look.ts';

test('signed out, there is only the sign-in screen', { timeout: 120_000 }, async (t) => {
  const factory = await browserFactory(t);
  const { page, errors, close } = await factory.open(undefined, 'sign-in');
  await sees(page, 'Sign in to the factory');
  assert.doesNotMatch(await everything(page), DEMO);
  assert.equal(await page.locator('#nav').isVisible(), false);
  await press(page, 'Sign in as viewer@factory.local');
  await sees(page, 'No runs yet');
  assert.deepEqual(errors, []);
  await close();
});

test('no screen shows a name, ticket or run from the demo', { timeout: 120_000 }, async (t) => {
  const factory = await browserFactory(t);
  await factory.planned();
  const { page, errors, close } = await factory.open('approver', 'screens');
  await sees(page, 'The plan for V1-900 is ready');
  assert.doesNotMatch(await everything(page), DEMO);
  for (const screen of ['Connectors', 'Access']) {
    await page.getByRole('button', { name: screen, exact: true }).first().click();
    await page.locator(`body.r-${screen.toLowerCase()}`).waitFor();
    await page.waitForTimeout(1500);
    const words = await everything(page);
    assert.doesNotMatch(words, DEMO, screen);
    assert.match(words, /version 1|not connected|no data/i, screen);
  }
  assert.deepEqual(errors, []);
  await close();
});

test('a question from the factory is answered in the bar', { timeout: 120_000 }, async (t) => {
  const usual = fakeAgent();
  let asked = 0;
  const factory = await browserFactory(t, {
    async ask(task) {
      if (!task.prompt.includes('Judge whether') || asked++ > 0) return usual.ask(task);
      const vague = { verdict: 'too-vague', questions: ['What should wave() say?'] };
      return { text: JSON.stringify(vague), worker: task.worker, tookMs: 1 };
    },
  });
  const { page, errors, close } = await factory.open('owner', 'question');
  await press(page, /^Start V1-900/);
  await sees(page, 'What should wave() say?');
  await page.locator('#cin').fill('It says wave.');
  await page.keyboard.press('Enter');
  await sees(page, 'The plan for V1-900 is ready');
  assert.deepEqual(errors, []);
  await close();
});
