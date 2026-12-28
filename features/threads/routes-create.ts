/** Creates a private thread in an owned folder or a run's repository folder. */

import type { Me } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotAllowed, NotFound } from '#contracts/api/http.ts';
import type { NewThread } from '#contracts/api/workspace/threads.ts';
import { UNNAMED_THREAD } from '#contracts/api/workspace/threads.ts';
import { view } from './routes-list.ts';
import { ownRun, required, scope, strict, titleIn } from './routes-shared.ts';
import type { ThreadsDeps } from './routes-types.ts';

export function createThread(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/threads',
    needs: 'view',
    handle: ({ me, body }) => create(deps, me, body),
  };
}

async function create(deps: ThreadsDeps, me: Me, body: unknown) {
  const ownerId = me.id;
  const value = newThreadIn(body);
  if (!value.runId && !deps.allows(me.role, 'start'))
    throw new NotAllowed('Your role does not allow this.');
  const place = scope(deps, ownerId);
  const run = value.runId ? await ownRun(deps, me, value.runId) : null;
  const old = run ? await deps.folders.forRun(place, run.id) : null;
  if (old) {
    await deps.folders.change(place, old.id, { archived: false });
    return view(deps, ownerId, old.id);
  }
  const folder = await folderFor(deps, ownerId, value.folderId, run);
  const added = await deps.folders.add(place, {
    id: deps.newId(),
    folderId: folder.id,
    runId: run?.id ?? null,
    title: value.title ?? run?.ticketId ?? UNNAMED_THREAD,
    createdAt: deps.now().toISOString(),
  });
  return view(deps, ownerId, added.id);
}

function newThreadIn(body: unknown): NewThread {
  const value = strict<Record<string, unknown>>(body, ['folderId', 'runId', 'title']);
  if (!value.folderId && !value.runId) throw new BadRequest('Choose a folder or run.');
  return {
    ...(value.folderId ? { folderId: required(value.folderId, 'Folder id') } : {}),
    ...(value.runId ? { runId: required(value.runId, 'Run id') } : {}),
    ...('title' in value ? { title: titleIn(value.title) } : {}),
  };
}

async function folderFor(
  deps: ThreadsDeps,
  ownerId: string,
  folderId: string | undefined,
  run: Awaited<ReturnType<ThreadsDeps['store']['get']>>,
) {
  if (folderId) {
    const folder = await deps.folders.get(scope(deps, ownerId), folderId);
    if (!folder) throw new NotFound('There is no such folder.');
    return folder;
  }
  if (!run) throw new BadRequest('Choose a folder or run.');
  const repo = deps.repoLabel(run.repo);
  return deps.folders.repoFolder(scope(deps, ownerId), repo, {
    id: deps.newId(),
    name: repo,
    createdAt: deps.now().toISOString(),
  });
}
