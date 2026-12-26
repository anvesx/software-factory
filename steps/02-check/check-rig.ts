/** Helpers for check.test.ts files. */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { sampleContext, sampleTicket } from '#packages/test-kit/samples.ts';
import { checkStep } from './check.ts';

export const reply = (over: object) =>
  JSON.stringify({ verdict: 'clear', goal: 'Show 0.30', outOfScope: ['tax'], ...over });
export const vague = (questions: string[]) => reply({ verdict: 'too-vague', questions });
export const workDir = mkdtempSync(path.join(tmpdir(), 'check-test-'));

export function setUp(answers: string[], act?: ConstructorParameters<typeof FakeAgent>[1]) {
  const agent = new FakeAgent(answers, act);
  const other = sampleTicket({ id: 'V1-901', title: 'Add a login page' });
  const others = [sampleTicket(), other, sampleTicket({ id: 'V1-902', status: 'closed' })];
  const step = checkStep({
    agent,
    workDir,
    otherTickets: async () => others,
    worker: 'sonnet' as const,
  });
  return { agent, step, context: sampleContext() };
}
