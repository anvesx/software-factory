/** Watches boards for assigned cards and starts runs. */
import type { StartDeps } from '#features/runs/start/start.ts';
import { startAssigned } from '#features/runs/start/start.ts';
import { startWatcher } from '#services/watcher/start-watcher.ts';
import type { Parts } from '../worlds/parts.ts';
import { assignedStarter } from './start-assigned.ts';
import { boardsToWatch } from './starters.ts';

export function watchBoards(parts: Parts, deps: StartDeps) {
  return startWatcher(
    {
      connections: boardsToWatch(parts.people, parts.stores.connections),
      assignments: parts.stores.assignments,
      feedFor: async ({ userId }) => (await parts.worlds.board(userId)).tickets,
      start: assignedStarter(parts.people, (request) => startAssigned(deps, request)),
      tell: async ({ userId }, ticketId, text) => {
        const board = await parts.worlds.board(userId);
        await board.tickets.comment(ticketId, 'factory', text);
      },
      log: console.error,
    },
    { everyMs: 10_000 },
  );
}
