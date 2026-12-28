/** Renames, moves or archives one of the person's own threads. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { ThreadChange } from '#contracts/api/workspace/threads.ts';
import type { OwnerScope } from '#contracts/ports/work/folders.ts';
import { view } from './routes-list.ts';
import { required, scope, strict, titleIn } from './routes-shared.ts';
import type { ThreadsDeps } from './routes-types.ts';

export function changeThread(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/threads/:id',
    needs: 'start',
    handle: async ({ me, params, body }) => {
      const change = changeIn(body);
      const place = scope(deps, me.id);
      if (change.folderId) await checkFolder(deps, place, change.folderId);
      const changed = await deps.folders.change(place, required(params.id, 'Thread id'), change);
      if (!changed) throw new NotFound('There is no such thread.');
      return view(deps, me.id, changed.id);
    },
  };
}

/** Each value came from outside, so its type is checked here and not taken from `ThreadChange`. */
function changeIn(body: unknown): ThreadChange {
  const value = strict<Record<string, unknown>>(body, ['title', 'folderId', 'archived']);
  if (!Object.keys(value).length) throw new BadRequest('Choose what to change.');
  return {
    ...('title' in value ? { title: titleIn(value.title) } : {}),
    ...('folderId' in value ? { folderId: required(value.folderId, 'Folder id') } : {}),
    ...('archived' in value ? { archived: archivedIn(value.archived) } : {}),
  };
}

function archivedIn(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new BadRequest('Archived must be true or false.');
  return value;
}

async function checkFolder(deps: ThreadsDeps, place: OwnerScope, id: string): Promise<void> {
  if (!(await deps.folders.get(place, id))) throw new NotFound('There is no such folder.');
}
