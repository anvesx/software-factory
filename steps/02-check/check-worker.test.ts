/** Tests that checkStep uses the worker from its deps, not a hardcoded name. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reply, setUp } from './check-rig.ts';

test('checkStep asks gemini-flash and nobody else when given gemini-flash', async () => {
  const { agent, step, context } = setUp([reply({})], undefined, 'gemini-flash' as const);
  assert.equal((await step(context)).kind, 'done');
  const { worker } = agent.tasks[0] ?? {};
  assert.equal(worker, 'gemini-flash', 'must use the worker from deps, not sonnet');
});
