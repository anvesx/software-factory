/** Watches each board for newly assigned cards and starts one run per card. */

import type { FullConnection } from '#contracts/ports/accounts/connections.ts';
import type { Assignment, AssignmentFeed, Assignments } from '#contracts/ports/work/assignments.ts';

/** The factory will not take this card. The message is what the person reads. */
export class StartRefused extends Error {}

export type WatcherDeps = {
  connections: () => Promise<FullConnection[]>;
  assignments: Assignments;
  feedFor: (connection: FullConnection) => Promise<AssignmentFeed>;
  start: (connection: FullConnection, ticketId: string) => Promise<string>;
  tell: (connection: FullConnection, ticketId: string, text: string) => Promise<void>;
  log: (line: string) => void;
};

export async function watchOnce(deps: WatcherDeps): Promise<void> {
  const connections = await deps.connections();
  await Promise.all(
    connections.map((connection) =>
      // One person's broken board must not stop the others.
      watchBoard(deps, connection).catch((error: Error) =>
        deps.log(`${connection.userId} ${error.message}`),
      ),
    ),
  );
}

async function watchBoard(deps: WatcherDeps, connection: FullConnection): Promise<void> {
  const feed = await deps.feedFor(connection);
  const cards = await feed.assignedTo(connection.pulse.personId);
  const problems = new Map(cards.map((card) => [card.ticketId, card.problem]));
  // A card that fails stays pending, so the next look tries it again.
  for (const assignment of await deps.assignments.sync(connection.userId, cards))
    await takeCard(deps, connection, assignment, problems.get(assignment.ticketId)).catch(
      (error: Error) => deps.log(`${connection.userId} ${assignment.ticketId} ${error.message}`),
    );
}

async function takeCard(
  deps: WatcherDeps,
  connection: FullConnection,
  { userId, ticketId }: Assignment,
  problem: string | null | undefined,
): Promise<void> {
  try {
    if (problem) throw new StartRefused(problem);
    const runId = await deps.start(connection, ticketId);
    await deps.assignments.started(userId, ticketId, runId);
  } catch (error) {
    if (!(error instanceof StartRefused)) throw error;
    // Saved first: if telling fails, the card is still not tried again and again.
    await deps.assignments.refused(userId, ticketId, error.message);
    await deps.tell(connection, ticketId, error.message);
  }
}
