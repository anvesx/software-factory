/** Two people with boards held in memory, and watched test set-up. */
import type { FullConnection } from '#contracts/ports/accounts/connections.ts';
import { memoryAssignments } from './memory-assignments.ts';
import { watchOnce } from './watcher.ts';

type Card = { ticketId: string; title: string; problem: string | null };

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

function connection(userId: string): FullConnection {
  return {
    userId,
    pulse: {
      url: 'http://pulse',
      projectId: 'p',
      projectName: 'P',
      personId: `pulse-${userId}`,
      personName: userId,
    },
    repos: [{ installationId: 1, repositoryId: 1, owner: 'o', repo: 'r', parentBranch: 'main' }],
  };
}

export function card(ticketId: string, problem: string | null = null): Card {
  return {
    ticketId,
    title: `Title of ${ticketId}`,
    problem,
  };
}
