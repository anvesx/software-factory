/** Wires private folder and thread routes from small route builders. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { changeThread } from './routes-change.ts';
import { createThread } from './routes-create.ts';
import { allThreads, foldersRoute, folderThreads, oneThread } from './routes-list.ts';
import { syncRoute } from './routes-sync.ts';
import type { ThreadsDeps } from './routes-types.ts';
import { createFolder, renameFolder } from './routes-write.ts';

export type { ThreadsDeps } from './routes-types.ts';

export function threadRoutes(deps: ThreadsDeps): ApiRoute[] {
  return [
    foldersRoute(deps),
    folderThreads(deps),
    allThreads(deps),
    oneThread(deps),
    createThread(deps),
    createFolder(deps),
    renameFolder(deps),
    // Before `changeThread`: the first route that matches wins, and `:id` would take "sync".
    syncRoute(deps),
    changeThread(deps),
  ];
}
