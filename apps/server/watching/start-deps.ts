/** What starting a run needs on this machine, for the web server and the board watcher. */
import { randomBytes } from 'node:crypto';
import type { StartDeps } from '#features/runs/start/start.ts';
import type { Parts } from '../worlds/parts.ts';

export function startDeps(parts: Parts, factoryVersion: string): StartDeps {
  return {
    store: parts.store,
    worldFor: async (id: string) => parts.worlds.board(id),
    customerId: parts.customerId,
    newId: () => randomBytes(6).toString('hex'),
    factoryVersion,
  };
}
