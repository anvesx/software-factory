/** Looks once at the reviews on one run's pull request, and records an approval that counts. */
import type { Run } from '#contracts/handoff/run.ts';
import type { CodeHost, Review } from '#contracts/ports/work/code-host.ts';
import { StaleRun } from '#contracts/ports/work/run-store.ts';
import type { Deps } from '#features/needs-you/decisions.ts';
import { collectRefusals, postRefusals } from './post-refusals.ts';
import type { People } from './who-approved.ts';

export type LookParts = Deps & People & { hostFor: (run: Run) => Promise<CodeHost> };

export async function lookAtPull(parts: LookParts, waiting: Run): Promise<void> {
  const evidence = parts.store.evidence(waiting);
  const opened = await evidence.latest('pull-request');
  if (!opened) return;
  const host = await parts.hostFor(waiting);
  const approvals = standingApprovals(await host.reviews(opened.number));
  if (approvals.length === 0) return;
  const pull = await host.getPullRequest(opened.number);
  if (pull.state === 'closed') return;

  // Someone may have decided on the page while GitHub answered.
  const run = await parts.store.get(waiting.id);
  if (run?.waitingFor !== 'merge-approval') return;

  const heads = { checked: opened.headCommit, live: pull.headCommit };
  const on = { run, evidence, patchId: opened.patchId, heads };
  try {
    const refusals = await collectRefusals(parts, on, approvals);
    if (refusals) await postRefusals(host, evidence, opened.number, refusals);
  } catch (error) {
    if (error instanceof StaleRun) return;
    throw error;
  }
}

/** Reviews come oldest first, and a later verdict replaces an earlier one. */
function standingApprovals(reviews: Review[]): Review[] {
  const latest = new Map(reviews.map((review) => [review.reviewerId, review]));
  return [...latest.values()].filter((review) => review.verdict === 'approved');
}
