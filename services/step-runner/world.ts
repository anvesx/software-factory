/** A small factory in memory for the runner's tests: real store, tiny steps, a ticket source. */

import type { Run } from '#contracts/handoff/run.ts';
import type { Step } from '#contracts/handoff/step.ts';
import type { Ticket, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRepo, sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { stepRunner } from './step-runner.ts';
import { stepsWith } from './steps.ts';

type OpenRunParts = {
  store: MemoryRunStore;
  ticket: Ticket;
  state: RunState;
  attempt: number;
};

export async function world(
  state: RunState,
  steps: Partial<Record<RunState, Step>> = {},
  attempt = 0,
) {
  const store = new MemoryRunStore();
  const ticket = sampleTicket();
  const comments: string[] = [];
  const tickets = mockTickets(ticket, comments);
  const openParts = { store, ticket, state, attempt };
  const open = (over: Partial<Run>) => openRun(openParts, over);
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

function mockTickets(ticket: Ticket, comments: string[]): TicketSource {
  return {
    list: async () => [ticket],
    get: async () => ({ ...ticket }),
    comment: async (_id, author, text) => void comments.push(`${author}: ${text}`),
    close: async () => undefined,
  };
}

async function openRun(
  { store, ticket, state, attempt }: OpenRunParts,
  over: Partial<Run>,
): Promise<Run> {
  const run = await store.create(sampleRun({ state, attempt, ...over }));
  if (state !== 'received') {
    await store.evidence(run).add('screen-result', { textHash: ticketHash(ticket) });
  }
  return run;
}
