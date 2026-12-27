/** In-memory assignments store for tests, following the port rules. */
import type { Assignment, Assignments } from '#contracts/ports/work/assignments.ts';

type CardSync = { ticketId: string; title: string };

export function memoryAssignments(): Assignments {
  const boards = new Map<string, Map<string, Assignment>>();
  const rows = (userId: string) => [...(boards.get(userId)?.values() ?? [])];
  const change = (userId: string, ticketId: string, changes: Partial<Assignment>) => {
    const row = boards.get(userId)?.get(ticketId);
    if (row) Object.assign(row, changes);
  };

  return {
    async sync(userId, cards) {
      const outcome = boards.has(userId) ? 'pending' : 'seen';
      const board = getBoard(boards, userId);
      unassignMissing(board, new Set(cards.map(({ ticketId }) => ticketId)));
      addNewAssignments(board, userId, outcome, cards);
      return rows(userId).filter((row) => row.assigned && row.outcome === 'pending');
    },
    started: async (userId, id, runId) => change(userId, id, { outcome: 'started', runId }),
    refused: async (userId, id, reason) => change(userId, id, { outcome: 'refused', reason }),
    list: async (userId) => rows(userId),
    forget: async (userId) => void boards.delete(userId),
  };
}

function getBoard(boards: Map<string, Map<string, Assignment>>, userId: string) {
  const board = boards.get(userId) ?? new Map<string, Assignment>();
  boards.set(userId, board);
  return board;
}

function unassignMissing(board: Map<string, Assignment>, active: Set<string>): void {
  for (const row of board.values()) {
    if (!active.has(row.ticketId)) row.assigned = false;
  }
}

function addNewAssignments(
  board: Map<string, Assignment>,
  userId: string,
  outcome: 'pending' | 'seen',
  cards: CardSync[],
): void {
  for (const { ticketId, title } of cards) {
    if (board.get(ticketId)?.assigned) continue;
    board.set(ticketId, {
      userId,
      ticketId,
      title,
      assigned: true,
      outcome,
      runId: null,
      reason: null,
      at: '',
    });
  }
}
