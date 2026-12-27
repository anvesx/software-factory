/** One customer's runs as the console lists them, the latest change first. */
import type { RunSummary } from '#contracts/api/console.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import type { StartDeps } from './start/start.ts';
import { summarize } from './view/summary.ts';

type Deps = Pick<StartDeps, 'store' | 'worldFor' | 'customerId'>;

export async function listRuns({ store, worldFor, customerId }: Deps): Promise<RunSummary[]> {
  const runs = await store.list(customerId);
  const sources = new Map<string | null, Promise<TicketSource | null>>();
  for (const { ownerId } of runs) {
    if (!sources.has(ownerId)) sources.set(ownerId, ticketsOf(worldFor, ownerId));
  }
  const read = await Promise.all(
    runs.map(async (run) => summarize(store, (await sources.get(run.ownerId)) ?? null, run)),
  );
  return read.map(({ summary }) => summary).sort((a, b) => (latest(a) < latest(b) ? 1 : -1));
}

/** The owner's tickets, or null: a broken connection must not hide the runs from others. */
export async function ticketsOf(worldFor: StartDeps['worldFor'], ownerId: string | null) {
  if (ownerId === null) return null;
  return worldFor(ownerId).then(
    ({ tickets }) => tickets,
    () => null,
  );
}

function latest({ updatedAt, id }: RunSummary): string {
  return updatedAt + id;
}
