/** Creates and renames a person's own folders. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { FolderChange, NewFolder } from '#contracts/api/workspace/threads.ts';
import { FolderNameTaken } from '#contracts/ports/work/folders.ts';
import { folderNameIn, required, scope, strict } from './routes-shared.ts';
import type { ThreadsDeps } from './routes-types.ts';

const TAKEN = 'You already have a folder with that name.';

export function createFolder(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/folders',
    needs: 'start',
    handle: async ({ me, body }) => {
      const value = strict<NewFolder>(body, ['name']);
      const name = folderNameIn(value.name);
      await checkRoom(deps, me.id, name);
      const createdAt = deps.now().toISOString();
      const folder = { id: deps.newId(), name, repo: null, createdAt };
      return deps.folders.create(scope(deps, me.id), folder).catch(refuseTaken);
    },
  };
}

async function checkRoom(deps: ThreadsDeps, ownerId: string, name: string): Promise<void> {
  const held = await checkNameFree(deps, ownerId, name);
  if (held >= 100) throw new BadRequest('You can have at most 100 folders.');
}

/** Returns how many folders the person has, after refusing a name another one holds. */
async function checkNameFree(deps: ThreadsDeps, ownerId: string, name: string, self?: string) {
  const folders = await deps.folders.list(scope(deps, ownerId));
  const taken = folders.some(
    (folder) => folder.id !== self && folder.name.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw new BadRequest(TAKEN);
  return folders.length;
}

/** Another tab can take the name after `checkNameFree` looked. */
function refuseTaken(error: unknown): never {
  throw error instanceof FolderNameTaken ? new BadRequest(TAKEN) : error;
}

export function renameFolder(deps: ThreadsDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/folders/:id',
    needs: 'start',
    handle: async ({ me, params, body }) => {
      const value = strict<FolderChange>(body, ['name']);
      const id = required(params.id, 'Folder id');
      const name = folderNameIn(value.name);
      await checkNameFree(deps, me.id, name, id);
      const changed = await deps.folders.rename(scope(deps, me.id), id, name).catch(refuseTaken);
      if (!changed) throw new NotFound('There is no such folder.');
      return changed;
    },
  };
}
