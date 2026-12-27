/** The deps shared by web.ts and watch.ts for starting runs. */
import { randomBytes } from 'node:crypto';
import type { StartDeps as RunsStartDeps } from '#features/runs/start/start.ts';
import type { Parts } from '../worlds/parts.ts';

export type StartDeps = RunsStartDeps;

export function startDeps(parts: Parts, factoryVersion: string): StartDeps {
  return {
    store: parts.store,
    worldFor: async (id: string) => parts.worlds.board(id),
    customerId: parts.customerId,
    newId: () => randomBytes(6).toString('hex'),
    factoryVersion,
  };
}
