/** Ready-made runs and tickets for tests. Pass only the fields the test is about. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { MemoryEvidence } from './fakes.ts';
import { traps } from './traps.ts';

export function sampleContext(over: Partial<StepContext> = {}): StepContext {
  return {
    run: sampleRun(),
    ticket: sampleTicket(),
    repo: sampleRepo(),
    evidence: new MemoryEvidence(),
    ...over,
  };
}

export const sampleRun = (over: Partial<Run> = {}): Run => ({
  id: 'run-1',
  customerId: 'devx',
  ownerId: null,
  ticketId: 'V1-900',
  repo: 'demo',
  repositoryId: null,
  parentBranch: 'main',
  state: 'received',
  resumeState: null,
  waitingFor: null,
  version: 1,
  attempt: 0,
  factoryVersion: 'abc123',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

export const sampleTicket = (over: Partial<Ticket> = {}): Ticket => ({
  id: 'V1-900',
  title: 'Fix the rounding in the total',
  body: 'The total of 0.1 and 0.2 shows 0.30000000000000004. It should show 0.30.',
  type: 'bug-fix',
  requester: 'asha@example.com',
  status: 'ready',
  blockedBy: [],
  allowedPaths: ['src'],
  target: { repository: null, branch: null },
  ...over,
});

export const sampleRepo = (over: Partial<RepoProfile> = {}): RepoProfile => ({
  name: 'demo',
  remoteUrl: '/nowhere/demo.git',
  parentBranch: 'main',
  setup: ['true'],
  tidy: ['true'],
  lintFiles: ['true'],
  typeCheck: ['true'],
  testFiles: ['node', '--test', '--test-reporter=tap'],
  passedLine: 'ok \\d+ - {name}',
  failedLine: 'not ok \\d+ - {name}',
  assertedLine: "code: 'ERR_ASSERTION'",
  traps,
  fullCheck: ['node', '--test'],
  protectedPaths: ['AGENTS.md', '.github'],
  ...over,
});
