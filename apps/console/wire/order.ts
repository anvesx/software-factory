/** The order the console lists runs in. */
import type { RunSummary } from '#contracts/api/console.ts';

/** Runs that wait for a person come first, then newest first. Ties keep the order they came in. */
export function runsInOrder(runs: RunSummary[]): RunSummary[] {
  const waits = (run: RunSummary) => Number(run.status === 'waiting');
  return [...runs].sort((a, b) => waits(b) - waits(a) || b.updatedAt.localeCompare(a.updatedAt));
}
