/** Files the runs a person may open into their private thread folders. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { scope, strict } from './routes-shared.ts';
import type { ThreadsDeps } from './routes-types.ts';

export function syncRoute(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/threads/sync',
    needs: 'view',
    handle: async ({ me, body }) => {
      strict(body, []);
      // A run nobody owns belongs to those who may open any run, as in `ownRun`.
      const shared = deps.allows(me.role, 'approve-plan');
      const runs = (await deps.store.list(deps.customerId))
        .filter((run) => run.ownerId === me.id || (shared && !run.ownerId))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      const added = await addRuns(deps, me.id, runs);
      return { added, more: added === 50 };
    },
  };
}

async function addRuns(
  deps: ThreadsDeps,
  ownerId: string,
  runs: Awaited<ReturnType<ThreadsDeps['store']['list']>>,
): Promise<number> {
  let added = 0;
  for (const run of runs) {
    if (added === 50) break;
    if (await deps.folders.forRun(scope(deps, ownerId), run.id)) continue;
    const repo = deps.repoLabel(run.repo);
    const folder = await deps.folders.repoFolder(scope(deps, ownerId), repo, {
      id: deps.newId(),
      name: repo,
      createdAt: deps.now().toISOString(),
    });
    const title = await threadTitle(deps, run, runs);
    const id = deps.newId();
    const thread = await deps.folders.add(scope(deps, ownerId), {
      id,
      folderId: folder.id,
      runId: run.id,
      title,
      createdAt: deps.now().toISOString(),
    });
    // Another id means a call at the same moment made this thread, and counts it.
    if (thread.id === id) added++;
  }
  return added;
}

/** Later runs of the same ticket are numbered, so two threads never read the same. */
async function threadTitle(
  deps: ThreadsDeps,
  run: Awaited<ReturnType<ThreadsDeps['store']['list']>>[number],
  runs: Awaited<ReturnType<ThreadsDeps['store']['list']>>,
): Promise<string> {
  const title = (await deps.titleOf(run).catch(() => run.ticketId)).slice(0, 110);
  const earlier = runs.filter((r) => r.ticketId === run.ticketId && r.updatedAt < run.updatedAt);
  return earlier.length ? `${title} (${earlier.length + 1})` : title;
}
