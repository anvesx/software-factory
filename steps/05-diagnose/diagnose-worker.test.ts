/** Tests that diagnoseStep uses the worker from its deps, not a hardcoded name. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { diagnoseStep } from './diagnose.ts';

const good = JSON.stringify({ cause: 'The total is not rounded.', files: ['src/total.ts'] });

async function setUp(answers: string[], worker: Worker) {
  const remote = await makeRemote({ 'src/total.ts': 'old\n' });
  const agent = new FakeAgent(answers);
  const context = sampleContext({ repo: sampleRepo({ remoteUrl: remote.url, setup: ['true'] }) });
  await context.evidence.add('intent', { goal: 'Round the total', outOfScope: ['Tax'] });
  await context.evidence.add('answer', { author: 'asha', text: 'Two decimals' });
  const deps = { agent, sandbox: openSandbox(), workDir: await tempDir(), worker };
  const run = () => diagnoseStep(deps)(context);
  return { agent, context, run };
}

test('diagnoseStep asks gemini-flash and nobody else when given gemini-flash', async () => {
  const { agent, run } = await setUp([good], 'gemini-flash' as const);
  assert.equal((await run()).kind, 'done');
  const { worker } = agent.tasks[0] ?? {};
  assert.equal(worker, 'gemini-flash', 'must use the worker from deps, not sonnet');
});
