/** Trace and single-prompt API routes with customer and role boundaries. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { NotAllowed, NotFound } from '#contracts/api/http.ts';
import type { Usage } from '#contracts/ports/accounts/usage.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { Viewer } from './calls.ts';
import { mayReadPrompt } from './calls.ts';
import { traceOf } from './trace.ts';

type Deps = {
  store: RunStore;
  usage: Usage;
  customerId: string;
  now: () => Date;
  allows: Viewer['allows'];
};
export function traceRoutes(deps: Deps): ApiRoute[] {
  return [traceRoute(deps), promptRoute(deps)];
}

function traceRoute(deps: Deps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/runs/:id/trace',
    needs: 'view',
    handle: async ({ me, params }) => {
      const run = await ownRun(deps, params.id ?? '');
      const requester = await requesterOf(deps.store, run);
      return traceOf(deps, { me, requester, allows: deps.allows }, run);
    },
  };
}

async function ownRun(deps: Deps, id: string) {
  const run = await deps.store.get(id);
  if (run?.customerId !== deps.customerId) throw new NotFound('No such run');
  return run;
}

async function requesterOf(
  store: RunStore,
  run: Awaited<ReturnType<typeof ownRun>>,
): Promise<string> {
  const event = (await store.events(run.id)).find(
    (item) => item.note === 'Run started' || item.note === 'Started because the card was assigned',
  );
  return event?.actor ?? 'unknown';
}

function promptRoute(deps: Deps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/runs/:id/trace/calls/:callId',
    needs: 'see-usage',
    handle: async ({ me, params }) => {
      const run = await ownRun(deps, params.id ?? '');
      const call = (await deps.usage.calls(deps.customerId, run.id))?.find(
        (item) => item.id === params.callId,
      );
      if (!call) throw new NotFound('No such call');
      const requester = await requesterOf(deps.store, run);
      const viewer = { me, requester, allows: deps.allows };
      if (!(await mayReadPrompt(viewer, deps.store.evidence(run), call.stage)))
        throw new NotAllowed('You may not read this prompt.');
      const cut = call.prompt.length > 100_000;
      return { id: call.id, prompt: call.prompt.slice(0, 100_000), cut, failure: call.failed };
    },
  };
}
