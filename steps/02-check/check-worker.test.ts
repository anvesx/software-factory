/** Tests that checkStep uses the worker from its deps, not a hardcoded name. */
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { sampleContext, sampleTicket } from '#packages/test-kit/samples.ts';
import { checkStep } from './check.ts';

const reply = (over: object) =>
  JSON.stringify({ verdict: 'clear', goal: 'Show 0.30', outOfScope: ['tax'], ...over });
const workDir = mkdtempSync(path.join(tmpdir(), 'check-worker-test-'));

function setUp(answers: string[], worker: Worker) {
  const agent = new FakeAgent(answers);
  const other = sampleTicket({ id: 'V1-901', title: 'Add a login page' });
  const others = [sampleTicket(), other, sampleTicket({ id: 'V1-902', status: 'closed' })];
  const step = checkStep({ agent, workDir, otherTickets: async () => others, worker });
  return { agent, step, context: sampleContext() };
}

test('checkStep asks gemini-flash and nobody else when given gemini-flash', async () => {
  const { agent, step, context } = setUp([reply({})], 'gemini-flash' as const);
  assert.equal((await step(context)).kind, 'done');
  const { worker } = agent.tasks[0] ?? {};
  assert.equal(worker, 'gemini-flash', 'must use the worker from deps, not sonnet');
});
