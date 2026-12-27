/** The plan page when something is off: bad content, a new plan, a small screen, nobody signed in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Agent } from '#contracts/ports/work/agent.ts';
import { fakeAgent } from '../../workers/fake-agent.ts';
import { browserFactory } from '../rig/factory.ts';
import { press } from '../rig/look.ts';

const BAD =
  'Add wave() <img src=x onerror="window.hit=1"><script>window.hit=1</script>[go](javascript:hit)';

/** Every plan it writes has another number, so a second plan is a new one. */
function planner(summary: string): Agent {
  const inner = fakeAgent();
  let plans = 0;
  return {
    async ask(task) {
      const answer = await inner.ask(task);
      if (!answer.text.includes('"study"')) return answer;
      plans += 1;
      const plan = JSON.parse(answer.text);
      const steps = [`${plan.steps[0]}, try ${plans}`, summary];
      return { ...answer, text: JSON.stringify({ ...plan, summary, steps }) };
    },
  };
}

test('what an agent wrote cannot run in the page', async (t) => {
  const factory = await browserFactory(t, planner(BAD));
  const run = await factory.planned();
  const { page } = await factory.open('approver');
  await page.goto(new URL(`/plan.html?run=${run.id}`, page.url()).href);
  await page.locator('#plan h2').first().waitFor();
  assert.equal(await page.evaluate(() => 'hit' in window), false);
  const bad = '#plan script, #plan [onerror], #plan a[href^="javascript"], #plan img';
  assert.equal(await page.locator(bad).count(), 0);
});

test('comments become a new plan, and an open page never approves a plan it does not show', async (t) => {
  const factory = await browserFactory(t, planner('Add wave()'));
  const run = await factory.planned();
  const { page, errors } = await factory.open('approver');
  await page.goto(new URL(`/plan.html?run=${run.id}`, page.url()).href);
  await page.locator('#plan').getByText('try 1').waitFor();
  await press(page, 'Comment on Tasks');
  await page.fill('#comment-text', 'Say it better');
  await press(page, 'Add comment');
  await page.locator('#comments').getByText('Say it better').waitFor();
  await page.fill('#ask-text', 'A half-written question');
  await press(page, 'Ask for a new plan');
  await page.locator('#plan').getByText('try 2').waitFor();
  assert.match(await page.locator('#say').innerText(), /plan changed/i);
  assert.equal(await page.inputValue('#ask-text'), 'A half-written question');
  assert.match(await page.locator('#comments .old').innerText(), /earlier plan/i);
  assert.deepEqual(errors, []);
});

test('the page fits a phone', async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page } = await factory.open('approver');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL(`/plan.html?run=${run.id}`, page.url()).href);
  await page.locator('#plan h2').first().waitFor();
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(wide <= 390, `${wide} px wide`);
});
