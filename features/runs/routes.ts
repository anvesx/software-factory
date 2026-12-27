/** The console's routes for reading tickets and runs, and for starting a run. */
import type { RunSummary } from '#contracts/api/console.ts';
import { type ApiRoute, NotFound } from '#contracts/api/http.ts';
import type { Patch } from '#contracts/handoff/evidence.ts';
import { NotConnected } from '#contracts/ports/connections.ts';
import type { TicketSource } from '#contracts/ports/ticket-source.ts';
import { detail } from './detail.ts';
import { type StartDeps, startRun } from './start.ts';
import { summarize } from './summary.ts';

export function runRoutes(
  deps: StartDeps & { diffOf: (patch: Patch) => Promise<string> },
): ApiRoute[] {
  const { store, worldFor, customerId, diffOf } = deps;
  /** The owner's tickets, or null: a broken connection must not hide the runs from others. */
  const ticketsOf = async (ownerId: string | null) => {
    if (ownerId === null) return null;
    return worldFor(ownerId).then(
      ({ tickets }) => tickets,
      () => null,
    );
  };
  return [
    {
      method: 'GET',
      path: '/api/tickets',
      needs: 'view',
      handle: async ({ me }) => {
        try {
          return await (await worldFor(me.id)).tickets.list();
        } catch (error) {
          if (error instanceof NotConnected) return [];
          throw error;
        }
      },
    },
    {
      method: 'GET',
      path: '/api/runs',
      needs: 'view',
      handle: async () => {
        const runs = await store.list(customerId);
        const sources = new Map<string | null, Promise<TicketSource | null>>();
        for (const { ownerId } of runs) {
          if (!sources.has(ownerId)) sources.set(ownerId, ticketsOf(ownerId));
        }
        const read = await Promise.all(
          runs.map(async (run) => summarize(store, (await sources.get(run.ownerId)) ?? null, run)),
        );
        const latest = ({ updatedAt, id }: RunSummary) => updatedAt + id;
        return read.map(({ summary }) => summary).sort((a, b) => (latest(a) < latest(b) ? 1 : -1));
      },
    },
    {
      method: 'GET',
      path: '/api/runs/:id',
      needs: 'view',
      handle: async ({ me, params }) => {
        const run = await store.get(params.id ?? '');
        if (run?.customerId !== customerId) throw new NotFound(`No run has the id ${params.id}`);
        const { summary, moments } = await summarize(store, await ticketsOf(run.ownerId), run);
        return detail(me, summary, moments, store.evidence(run), diffOf);
      },
    },
    {
      method: 'POST',
      path: '/api/runs',
      needs: 'start',
      handle: async ({ me, body }) => {
        const { run, tickets } = await startRun(deps, me, body);
        return (await summarize(store, tickets, run)).summary;
      },
    },
  ];
}
