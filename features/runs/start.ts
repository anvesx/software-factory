/** Opens a run for a ticket that is ready and whose blockers are all closed. */
import type { Me } from '#contracts/api/console.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/run-store.ts';
import { TicketNotFound, type TicketSource } from '#contracts/ports/ticket-source.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { STARTED } from './summary.ts';

export type StartDeps = {
  store: RunStore;
  tickets: TicketSource;
  customerId: string;
  repo: { name: string };
  newId: () => string;
  factoryVersion: string;
};

function ticketIdIn(body: unknown): string {
  const value = (body as { value?: unknown } | null | undefined)?.value;
  if (typeof value !== 'string' || value === '') throw new BadRequest('Name the ticket to start');
  return value;
}

export async function startRun(deps: StartDeps, me: Me, body: unknown): Promise<Run> {
  const id = ticketIdIn(body);
  const ticket = await deps.tickets.get(id).catch((error: unknown) => {
    throw error instanceof TicketNotFound ? new NotFound(error.message) : error;
  });
  if (ticket.status !== 'ready')
    throw new BadRequest(`Ticket ${id} is ${ticket.status}, not ready`);
  for (const blocker of ticket.blockedBy) {
    // A blocker that does not exist is not closed either.
    const found = await deps.tickets.get(blocker).catch((error: unknown) => {
      if (error instanceof TicketNotFound) return null;
      throw error;
    });
    if (found?.status !== 'closed') {
      throw new BadRequest(`Ticket ${id} waits for ${blocker}, which is not closed`);
    }
  }
  const run = await deps.store.create({
    id: deps.newId(),
    customerId: deps.customerId,
    ownerId: null,
    ticketId: ticket.id,
    repo: deps.repo.name,
    state: 'received',
    resumeState: null,
    waitingFor: null,
    attempt: 1,
    factoryVersion: deps.factoryVersion,
  });
  return moveRun(deps.store, run, { to: 'received', actor: me.email, note: STARTED });
}
