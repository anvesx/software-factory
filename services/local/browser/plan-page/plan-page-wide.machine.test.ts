/** Long lines of code in an answer stay inside the column beside the plan. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Agent } from '#contracts/ports/work/agent.ts';
import { CHAT_ANSWER, fakeAgent } from '../../workers/fake-agent.ts';
import { browserFactory } from '../rig/factory.ts';
import { press } from '../rig/look.ts';
import { openPlan } from '../rig/plan-page-rig.ts';

const LONG_LINE = `const greeting = ${"'hello' + ".repeat(20)}'end';`;

/** Answers a question with one very long line of code. */
function codeAgent(): Agent {
  const inner = fakeAgent();
  return {
    async ask(task) {
      const answer = await inner.ask(task);
      if (!answer.text.includes(CHAT_ANSWER)) return answer;
      return { ...answer, text: `Here it is:\n\n\`\`\`ts\n${LONG_LINE}\n\`\`\`` };
    },
  };
}

test('a long line of code in an answer does not widen the comments column', async (t) => {
  const factory = await browserFactory(t, codeAgent());
  const { page, leave } = await openPlan(factory, (await factory.planned()).id);
  await page.fill('#ask-text', 'Show me the code');
  await press(page, /^Ask$/);
  const code = page.locator('#chat pre');
  await code.waitFor();
  const column = await page
    .locator('aside')
    .evaluate((one) => ({ shown: one.clientWidth, needed: one.scrollWidth }));
  assert.ok(column.needed <= column.shown, `${column.needed} px in a ${column.shown} px column`);
  assert.equal(await code.evaluate((one) => one.scrollWidth > one.clientWidth), true);
  assert.equal(await code.evaluate((one) => getComputedStyle(one).overflowX), 'auto');
  await leave();
});
