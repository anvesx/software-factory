/** Posts a waiting plan to its ticket once, as a Markdown file. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { planFile } from '#packages/plan-text/plan-file.ts';

type Parts = {
  store: RunStore;
  customerId: string;
  tickets: (run: { ownerId: string | null }) => Promise<TicketSource>;
  /** The address of the page where people read, discuss and approve this run's plan. */
  pageOf: (run: Run) => string;
  now: () => number;
  log: (line: string) => void;
};

const RETRY_MS = 60_000;

export function planPoster(parts: Parts) {
  const { store, customerId, now, log } = parts;
  const retryAt = new Map<string, number>();
  let current: Promise<void> | null = null;

  async function postOnce(run: Run): Promise<void> {
    try {
      const evidence = store.evidence(run);
      const hash = await planHash(evidence);
      if (!hash) return;
      const posted = await evidence.all('plan-posted');
      if (posted.some((each) => each.planHash === hash)) return;
      await post(parts, run, evidence, hash);
    } catch (error) {
      retryAt.set(run.id, now() + RETRY_MS);
      log(`Could not put the plan on ${run.ticketId}: ${message(error)}`);
    }
  }

  async function look(): Promise<void> {
    const runs = await store.list(customerId);
    const waiting = runs.filter(
      (run) => run.waitingFor === 'plan-approval' && now() >= (retryAt.get(run.id) ?? 0),
    );
    await Promise.all(waiting.map(postOnce));
  }

  /** A second look while the first still runs waits for the first. It never throws. */
  function tick(): Promise<void> {
    current ??= look()
      .catch((error) => log(`Could not look for plans to post: ${message(error)}`))
      .finally(() => {
        current = null;
      });
    return current;
  }

  return { tick };
}

async function post(parts: Parts, run: Run, evidence: EvidenceLog, hash: string): Promise<void> {
  const source = await parts.tickets(run);
  const { title } = await source.get(run.ticketId);
  const name = `${run.ticketId}-plan.md`;
  const says = `The plan is ready. Read it, comment on it and approve it here: ${parts.pageOf(run)}

It waits for a person's approval. The same plan is in the attached file, ${name}.`;
  const text = await planFile(run.ticketId, title, evidence);
  await source.comment(run.ticketId, 'factory', says, { name, text });
  await evidence.add('plan-posted', { planHash: hash });
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
