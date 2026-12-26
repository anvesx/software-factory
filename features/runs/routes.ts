/** The console's routes for reading tickets and runs, and for starting a run. */
import { type ApiRoute, NotFound } from '#contracts/api/http.ts';
import type { Patch } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import { detail } from './detail.ts';
import { type StartDeps, startRun } from './start.ts';
import { summarize } from './summary.ts';

export function runRoutes(
  deps: StartDeps & { repo: RepoProfile; diffOf: (patch: Patch) => Promise<string> },
): ApiRoute[] {
  const { store, tickets, customerId, diffOf } = deps;
  return [
    { method: 'GET', path: '/api/tickets', needs: 'view', handle: () => tickets.list() },
    {
      method: 'GET',
      path: '/api/runs',
      needs: 'view',
      handle: async () => {
        const runs = await store.list(customerId);
        const read = await Promise.all(runs.map((run) => summarize(store, tickets, run)));
        return read.map(({ summary }) => summary);
      },
    },
    {
      method: 'GET',
      path: '/api/runs/:id',
      needs: 'view',
      handle: async ({ me, params }) => {
        const run = await store.get(params.id ?? '');
        if (run?.customerId !== customerId) throw new NotFound(`No run has the id ${params.id}`);
        const { summary, moments } = await summarize(store, tickets, run);
        return detail(me, summary, moments, store.evidence(run), diffOf);
      },
    },
    {
      method: 'POST',
      path: '/api/runs',
      needs: 'start',
      handle: async ({ me, body }) => {
        const run = await startRun(deps, me, body);
        return (await summarize(store, tickets, run)).summary;
      },
    },
  ];
}
