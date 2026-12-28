/** A check step with a fake agent and two other tickets, for the check step's tests. */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { sampleContext, sampleTicket } from '#packages/test-kit/samples.ts';
import { checkStep } from './check.ts';

const workDir = mkdtempSync(path.join(tmpdir(), 'check-test-'));

export function vague(questions: string[]) {
  return reply({ verdict: 'too-vague', questions });
}

export function reply(over: object) {
  return JSON.stringify({ verdict: 'clear', goal: 'Show 0.30', outOfScope: ['tax'], ...over });
}

export function setUp(
  answers: string[],
  act?: ConstructorParameters<typeof FakeAgent>[1],
  worker: Worker = 'sonnet',
) {
  const agent = new FakeAgent(answers, act);
  const other = sampleTicket({ id: 'V1-901', title: 'Add a login page' });
  const others = [sampleTicket(), other, sampleTicket({ id: 'V1-902', status: 'closed' })];
  const step = checkStep({
    agent,
    workDir,
    otherTickets: async () => others,
    worker,
  });
  return { agent, step, context: sampleContext() };
}
