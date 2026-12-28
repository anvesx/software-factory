/** Opens a run for a ticket that is ready and whose blockers are all closed. */
import type { Me } from '#contracts/api/console.ts';
import { BadRequest } from '#contracts/api/http.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { ASSIGNED, STARTED } from '../view/summary.ts';
import type { StartWorld } from './place.ts';
import { placeFor } from './place.ts';
import { readyTicket } from './ready-ticket.ts';

export type StartDeps = {
  store: RunStore;
  worldFor: (userId: string) => Promise<StartWorld>;
  customerId: string;
  newId: () => string;
  factoryVersion: string;
};

/** The new run, and the tickets it was started from, so nobody has to connect twice. */
type Started = { run: Run; tickets: TicketSource };

type Start = { owner: { id: string; email: string }; ticketId: string; note: string };

export async function startRun(deps: StartDeps, me: Me, body: unknown): Promise<Started> {
  return start(deps, { owner: me, ticketId: ticketIdIn(body), note: STARTED });
}

function ticketIdIn(body: unknown): string {
  const value = (body as { value?: unknown } | null | undefined)?.value;
  if (typeof value !== 'string' || value === '') throw new BadRequest('Name the ticket to start');
  return value;
}

async function start(deps: StartDeps, { owner, ticketId, note }: Start): Promise<Started> {
  const world = await deps.worldFor(owner.id);
  const ticket = await readyTicket(world.tickets, ticketId);
  const place = await placeFor(world, ticket.target);
  const run = await deps.store.create({
    id: deps.newId(),
    customerId: deps.customerId,
    ownerId: owner.id,
    ticketId: ticket.id,
    ...place,
    state: 'received',
    resumeState: null,
    waitingFor: null,
    attempt: 1,
    factoryVersion: deps.factoryVersion,
  });
  const saved = await moveRun(deps.store, run, { to: 'received', actor: owner.email, note });
  return { run: saved, tickets: world.tickets };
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
