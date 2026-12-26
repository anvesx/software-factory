/** Tests that planStep uses the worker from its deps, not a hardcoded name. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Worker } from '#contracts/ports/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { planStep } from './plan.ts';

const good = { summary: 'Round the total', steps: ['Round it'], paths: ['src/a.ts'] };

async function setUp(worker: Worker) {
  const { url, commit } = await makeRemote({ 'src/a.ts': 'one' });
  const context = sampleContext({
    repo: sampleRepo({ remoteUrl: url, protectedPaths: ['src/keys'] }),
  });
  await context.evidence.add('intent', { goal: 'Show 0.30', outOfScope: ['currencies'] });
  await context.evidence.add('diagnosis', {
    base: commit,
    cause: 'No rounding',
    files: ['src/a.ts'],
  });
  const agent = new FakeAgent([JSON.stringify(good)]);
  const workDir = await tempDir();
  const step = planStep({ agent, workDir, worker });
  return { agent, context, run: () => step(context) };
}

test('planStep asks gemini-flash and nobody else when given gemini-flash', async () => {
  const { agent, run } = await setUp('gemini-flash' as const);
  assert.equal((await run()).kind, 'done');
  const { worker } = agent.tasks[0] ?? {};
  assert.equal(worker, 'gemini-flash', 'must use the worker from deps, not sonnet');
});
