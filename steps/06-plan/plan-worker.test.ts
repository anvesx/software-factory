/** Tests that planStep uses the worker from its deps, not a hardcoded name. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { good, setUp } from './fixtures.ts';

test('planStep asks gemini-flash and nobody else when given gemini-flash', async () => {
  const { agent, run } = await setUp(good, 'gemini-flash' as const);
  assert.equal((await run()).kind, 'done');
  const { worker } = agent.tasks[0] ?? {};
  assert.equal(worker, 'gemini-flash', 'must use the worker from deps, not sonnet');
});
