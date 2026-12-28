/** Postgres implementation of the owner-scoped folders port. */
import type { Pool } from 'pg';
import type { Folders } from '#contracts/ports/work/folders.ts';
import { page } from './page.ts';
import { folders, oneFolder, oneThread, runThread } from './read.ts';
import { repoFolder } from './repo-folder.ts';
import { addFolder, rename } from './write-folders.ts';
import { addThread, changeThread } from './write-threads.ts';

export function postgresFolders(pool: Pool): Folders {
  return {
    list: (s) => folders(pool, s),
    get: (s, id) => oneFolder(pool, s, id),
    create: (s, f) => addFolder(pool, s, f),
    rename: (s, id, n) => rename(pool, s, id, n),
    thread: (s, id) => oneThread(pool, s, id),
    forRun: (s, id) => runThread(pool, s, id),
    add: (s, d) => addThread(pool, s, d),
    change: (s, id, c) => changeThread(pool, s, id, c),
    repoFolder: (s, r, d) => repoFolder(pool, s, r, d),
    page: (s, o) => page(pool, s, o),
  };
}
