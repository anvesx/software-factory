/** Starts a run for an assigned card, and says which failures the card should be told about. */
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { RunExists } from '#contracts/ports/work/run-store.ts';
import { StartRefused } from '#services/watcher/watcher.ts';

const REFUSALS = [BadRequest, NotFound, RunExists, NotConnected];

export function assignedStarter(
  people: { list(): Promise<{ id: string; email: string }[]> },
  start: (request: { owner: { id: string; email: string }; ticketId: string }) => Promise<string>,
) {
  return async (connection: { userId: string }, ticketId: string): Promise<string> => {
    const person = (await people.list()).find((p) => p.id === connection.userId);
    if (!person) throw new StartRefused('The assigned person is no longer here.');
    try {
      return await start({ owner: { id: person.id, email: person.email }, ticketId });
    } catch (error) {
      if (isRefusal(error)) throw new StartRefused(error.message);
      throw error;
    }
  };
}

/** True for a "no" that asking again will not change, so the card is told instead of retried. */
function isRefusal(error: unknown): error is Error {
  return REFUSALS.some((kind) => error instanceof kind);
}
