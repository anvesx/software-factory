/** Opens a run for a ticket that is ready and whose blockers are all closed. */
import type { Me } from '#contracts/api/console.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { ASSIGNED, STARTED } from '../view/summary.ts';

export type StartDeps = {
  store: RunStore;
  worldFor: (userId: string) => Promise<{ tickets: TicketSource; repo: { name: string } }>;
  customerId: string;
  newId: () => string;
  factoryVersion: string;
};

/** The new run, and the tickets it was started from, so nobody has to connect twice. */
type Started = { run: Run; tickets: TicketSource };

function ticketIdIn(body: unknown): string {
  const value = (body as { value?: unknown } | null | undefined)?.value;
  if (typeof value !== 'string' || value === '') throw new BadRequest('Name the ticket to start');
  return value;
}

type Start = { owner: { id: string; email: string }; ticketId: string; note: string };

async function start(deps: StartDeps, { owner, ticketId, note }: Start): Promise<Started> {
  const world = await deps.worldFor(owner.id);
  const ticket = await world.tickets.get(ticketId).catch((error: unknown) => {
    throw error instanceof TicketNotFound ? new NotFound(error.message) : error;
  });
  if (ticket.status !== 'ready')
    throw new BadRequest(`Ticket ${ticketId} is ${ticket.status}, not ready`);
  for (const blocker of ticket.blockedBy) {
    // A blocker that does not exist is not closed either.
    const found = await world.tickets.get(blocker).catch((error: unknown) => {
      if (error instanceof TicketNotFound) return null;
      throw error;
    });
    if (found?.status !== 'closed') {
      throw new BadRequest(`Ticket ${ticketId} waits for ${blocker}, which is not closed`);
    }
  }
  const run = await deps.store.create({
    id: deps.newId(),
    customerId: deps.customerId,
    ownerId: owner.id,
    ticketId: ticket.id,
    repo: world.repo.name,
    state: 'received',
    resumeState: null,
    waitingFor: null,
    attempt: 1,
    factoryVersion: deps.factoryVersion,
  });
  const saved = await moveRun(deps.store, run, { to: 'received', actor: owner.email, note });
  return { run: saved, tickets: world.tickets };
}

export async function startRun(deps: StartDeps, me: Me, body: unknown): Promise<Started> {
  return start(deps, { owner: me, ticketId: ticketIdIn(body), note: STARTED });
}

/** Starts a run for an owner who was assigned a card. */
export async function startAssigned(
  deps: StartDeps,
  { owner, ticketId }: Omit<Start, 'note'>,
): Promise<string> {
  const existing = (await deps.store.list(deps.customerId)).find(
    (r) => r.ticketId === ticketId && r.ownerId === owner.id && !isFinal(r.state),
  );
  if (existing) return existing.id;
  const { run } = await start(deps, { owner, ticketId, note: ASSIGNED });
  return run.id;
}
