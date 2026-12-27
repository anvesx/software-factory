/** What the real workers do when the day's Gemini limit is reached: stop at once and say why. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { memorySpending } from '#services/model-door/cap/spending-rig.ts';
import { startGoogle } from './adk-google.ts';
import { start as startAdk } from './adk-rig.ts';
import { skip, start as startAntigravity } from './antigravity-rig.ts';

const REASON = /The Gemini limit of \$0\.00 for today .*GEMINI_DAILY_LIMIT_USD/;

test('the ADK worker stops and says the limit is reached', async (t) => {
  const spending = memorySpending(0);
  const { ask, asked } = await startAdk(t, () => [], spending);
  await assert.rejects(ask(), REASON);
  assert.equal(asked.length, 0);
  assert.ok(spending.refused.length >= 1 && spending.refused.length <= 3);
});

test('the Antigravity worker stops and says the limit is reached', { skip }, async (t) => {
  const spending = memorySpending(0);
  const { doorPort, asked } = await startGoogle(t, () => [], spending);
  const { ask } = await startAntigravity(t, () => [], { otherDoor: doorPort });
  await assert.rejects(ask(), REASON);
  assert.equal(asked.length, 0);
  assert.ok(spending.refused.length >= 1 && spending.refused.length <= 3);
});
