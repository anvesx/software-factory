/** A small factory in memory for the runner's tests: real store, tiny steps, a ticket source. */

import type { Run } from '#contracts/handoff/run.ts';
import type { Step, StepResult } from '#contracts/handoff/step.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import { RUN_STATES } from '#contracts/run-states/states.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { stepRunner } from './step-runner.ts';

export const done: Step = async () => ({ kind: 'done', note: 'ok' });
export const answer =
  (result: StepResult): Step =>
  async () =>
    result;

/** Every state's step: `received` screens, the others just finish, and `steps` wins. */
export function stepsWith(
  steps: Partial<Record<RunState, Step>> = {},
): Record<RunState, Step | null> {
  const screen: Step = async ({ ticket, evidence }) => {
    await evidence.add('screen-result', { textHash: ticketHash(ticket) });
    return { kind: 'done', note: 'screened' };
  };
  const all = Object.fromEntries(
    RUN_STATES.map((s) => [s, s === 'closed' ? null : s === 'received' ? screen : done]),
  ) as Record<RunState, Step | null>;

  return { ...all, ...steps };
}

export async function world(
  state: RunState,
  steps: Partial<Record<RunState, Step>> = {},
  attempt = 0,
) {
  const store = new MemoryRunStore();
  const ticket = sampleTicket();
  const comments: string[] = [];
  const tickets: TicketSource = {
    list: async () => [ticket],
    get: async () => ({ ...ticket }),
    comment: async (_id, author, text) => void comments.push(`${author}: ${text}`),
    close: async () => {},
  };
  const open = async (over: Partial<Run>) => {
    const run = await store.create(sampleRun({ state, attempt, ...over }));
    if (state !== 'received') {
      await store.evidence(run).add('screen-result', { textHash: ticketHash(ticket) });
    }
    return run;
  };
  const run = await open({});
  const runner = stepRunner({
    store,
    customerId: 'devx',
    maxAttempts: 3,
    world: async () => ({ tickets, repo: sampleRepo(), steps: stepsWith(steps) }),
  });
  const turn = async () => {
    await runner.tick();
    await runner.idle();
  };
  const current = async () => {
    const found = await store.get(run.id);
    if (!found) throw new Error('The run is gone');
    return found;
  };
  return { store, ticket, comments, runner, open, run, turn, current };
}
