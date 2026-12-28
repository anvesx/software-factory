/** The console's routes for reading tickets and runs, and for starting a run. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { NotFound } from '#contracts/api/http.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { listRuns, ticketsOf } from './list.ts';
import type { StartDeps } from './start/start.ts';
import { startRun } from './start/start.ts';
import type { TraceParts } from './trace/wiring.ts';
import { tracesOf } from './trace/wiring.ts';
import { detail } from './view/detail.ts';
import { summarize } from './view/summary.ts';

type Deps = StartDeps & { diffOf: (patch: Patch) => Promise<string> };

export function runRoutes(deps: Deps & Partial<TraceParts>): ApiRoute[] {
  const routes = [ticketListRoute(deps), runListRoute(deps), runRoute(deps), startRoute(deps)];
  return [...routes, ...tracesOf(deps)];
}

function ticketListRoute({ worldFor }: Deps): ApiRoute {
  return {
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
  };
}

function runListRoute(deps: Deps): ApiRoute {
  return { method: 'GET', path: '/api/runs', needs: 'view', handle: async () => listRuns(deps) };
}

function runRoute({ store, worldFor, customerId, diffOf }: Deps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/runs/:id',
    needs: 'view',
    handle: async ({ me, params }) => {
      const run = await store.get(params.id ?? '');
      if (run?.customerId !== customerId) throw new NotFound(`No run has the id ${params.id}`);
      const read = await summarize(store, await ticketsOf(worldFor, run.ownerId), run);
      return detail(me, read, store.evidence(run), diffOf);
    },
  };
}

function startRoute(deps: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/runs',
    needs: 'start',
    handle: async ({ me, body }) => {
      const { run, tickets } = await startRun(deps, me, body);
      return (await summarize(deps.store, tickets, run)).summary;
    },
  };
}
