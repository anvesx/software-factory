/** Read routes that return only the signed-in person's private threads. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { NotFound } from '#contracts/api/http.ts';
import { runStatus } from '#packages/run-status/index.ts';
import { pageQuery, shownIn } from './page-query.ts';
import { required, scope } from './routes-shared.ts';
import type { ThreadsDeps } from './routes-types.ts';

export function foldersRoute(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/folders',
    needs: 'view',
    handle: async ({ me }) => ({ folders: await deps.folders.list(scope(deps, me.id)) }),
  };
}

export function folderThreads(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/folders/:id/threads',
    needs: 'view',
    handle: async ({ me, params, query }) => {
      const id = required(params.id, 'Folder id');
      if (!(await deps.folders.get(scope(deps, me.id), id)))
        throw new NotFound('There is no such folder.');
      const shown = shownIn(query.status);
      const asked = { folderId: id, shown, ...pageQuery(query) };
      const found = await deps.folders.page(scope(deps, me.id), asked);
      return { ...found, showing: shown };
    },
  };
}

export function allThreads(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/threads',
    needs: 'view',
    handle: ({ me, query }) => deps.folders.page(scope(deps, me.id), pageQuery(query)),
  };
}

export function oneThread(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/threads/:id',
    needs: 'view',
    handle: ({ me, params }) => view(deps, me.id, required(params.id, 'Thread id')),
  };
}

export async function view(deps: ThreadsDeps, ownerId: string, id: string) {
  const place = scope(deps, ownerId);
  const thread = await deps.folders.thread(place, id);
  if (!thread) throw new NotFound('There is no such thread.');
  const folder = await deps.folders.get(place, thread.folderId);
  if (!folder) throw new NotFound('There is no such thread.');
  const run = thread.runId ? await deps.store.get(thread.runId) : null;
  return { thread: { ...thread, status: run ? runStatus(run) : null }, folderName: folder.name };
}
