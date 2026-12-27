/** Counts an owner's approving review on GitHub as the merge approval. GitHub is asked, it never calls us. */
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { LookParts } from './look-at-pull.ts';
import { lookAtPull } from './look-at-pull.ts';

type Parts = LookParts & {
  store: RunStore;
  customerId: string;
  now: () => number;
  log: (line: string) => void;
};

const EVERY_MS = 10_000;
const RETRY_MS = 60_000;

export function githubApprovals(parts: Parts) {
  const { store, now, log } = parts;
  /** When each waiting run is looked at next. */
  let nextLook = new Map<string, number>();
  let current: Promise<void> | null = null;

  async function lookAt(run: Run): Promise<void> {
    nextLook.set(run.id, now() + EVERY_MS);
    try {
      await lookAtPull(parts, run);
    } catch (error) {
      nextLook.set(run.id, now() + RETRY_MS);
      log(`Approvals on GitHub for run ${run.id}: ${message(error)}`);
    }
  }

  async function look(): Promise<void> {
    const runs = await store.list(parts.customerId);
    const waiting = runs.filter((run) => run.waitingFor === 'merge-approval');
    const known = nextLook;
    nextLook = new Map(waiting.map((run) => [run.id, known.get(run.id) ?? now()]));
    const due = waiting.filter((run) => now() >= (nextLook.get(run.id) ?? 0));
    await Promise.all(due.map(lookAt));
  }

  /** Never throws. Ticks that overlap share one look. */
  function tick(): Promise<void> {
    current ??= look()
      .catch((error) => log(`Approvals on GitHub: ${message(error)}`))
      .finally(() => {
        current = null;
      });
    return current;
  }

  return { tick };
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
