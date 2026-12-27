/** Two people with boards held in memory, and a memory `Assignments` that follows the port's rules. */

import type { FullConnection } from '#contracts/ports/accounts/connections.ts';
import type { Assignment, Assignments } from '#contracts/ports/work/assignments.ts';
import { watchOnce } from './watcher.ts';

type Card = { ticketId: string; title: string; problem: string | null };
export const card = (ticketId: string, problem: string | null = null): Card => ({
  ticketId,
  title: `Title of ${ticketId}`,
  problem,
});

function memoryAssignments(): Assignments {
  const boards = new Map<string, Map<string, Assignment>>();
  const rows = (userId: string) => [...(boards.get(userId)?.values() ?? [])];
  const change = (userId: string, ticketId: string, changes: Partial<Assignment>) => {
    const row = boards.get(userId)?.get(ticketId);
    if (row) Object.assign(row, changes);
  };
  return {
    async sync(userId, cards) {
      const outcome = boards.has(userId) ? 'pending' : 'seen';
      const board = boards.get(userId) ?? new Map<string, Assignment>();
      boards.set(userId, board);
      const now = new Set(cards.map(({ ticketId }) => ticketId));
      for (const row of board.values()) if (!now.has(row.ticketId)) row.assigned = false;
      const fresh = { userId, assigned: true, outcome, runId: null, reason: null, at: '' } as const;
      for (const { ticketId, title } of cards)
        if (!board.get(ticketId)?.assigned) board.set(ticketId, { ...fresh, ticketId, title });
      return rows(userId).filter((row) => row.assigned && row.outcome === 'pending');
    },
    started: async (userId, id, runId) => change(userId, id, { outcome: 'started', runId }),
    refused: async (userId, id, reason) => change(userId, id, { outcome: 'refused', reason }),
    list: async (userId) => rows(userId),
    forget: async (userId) => void boards.delete(userId),
  };
}

const connection = (userId: string): FullConnection => ({
  userId,
  pulse: {
    url: 'http://pulse',
    projectId: 'p',
    projectName: 'P',
    personId: `pulse-${userId}`,
    personName: userId,
  },
  github: { installationId: 1, repositoryId: 1, owner: 'o', repo: 'r' },
});

/** Every part can be replaced by assigning to it; `look()` uses what is there now. */
export function watched() {
  const boards: Record<string, Card[]> = { ana: [], ben: [] };
  const starts: string[] = [];
  const told: string[] = [];
  const logged: string[] = [];
  const assignments = memoryAssignments();
  const deps = {
    connections: async () => Object.keys(boards).map(connection),
    assignments,
    feedFor: async ({ userId }: FullConnection) => ({
      assignedTo: async (personId: string) =>
        personId === `pulse-${userId}` ? (boards[userId] ?? []) : [],
    }),
    start: async ({ userId }: FullConnection, ticketId: string) => {
      starts.push(`${userId} ${ticketId}`);
      return `run-${starts.length}`;
    },
    tell: async ({ userId }: FullConnection, ticketId: string, text: string) => {
      told.push(`${userId} ${ticketId} ${text}`);
    },
    log: (line: string) => void logged.push(line),
  };
  return { boards, starts, told, logged, assignments, deps, look: () => watchOnce(deps) };
}
