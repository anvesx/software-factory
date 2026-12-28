/**
 * The first look at a newly chosen board. It remembers the cards already assigned, so only cards
 * assigned after this moment start runs. The web server calls it when a person connects Pulse.
 */
import type { AssignmentFeed, Assignments } from '#contracts/ports/work/assignments.ts';

type Deps = {
  personOf(userId: string): Promise<string>;
  boardOf(userId: string): Promise<AssignmentFeed>;
  sync: Assignments['sync'];
  log(line: string): void;
};

export function firstLook({ personOf, boardOf, sync, log }: Deps) {
  return async (userId: string): Promise<void> => {
    try {
      const board = await boardOf(userId);
      await sync(userId, await board.assignedTo(await personOf(userId)));
    } catch (error) {
      // The person is connected all the same: the watcher takes the first look instead.
      const reason = error instanceof Error ? error.message : String(error);
      log(`${userId} first look at the board failed: ${reason}`);
    }
  };
}
