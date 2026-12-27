/** Looks once at the reviews on one run's pull request, and records an approval that counts. */
import { NotAllowed } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { CodeHost, Review } from '#contracts/ports/work/code-host.ts';
import { StaleRun } from '#contracts/ports/work/run-store.ts';
import type { Deps } from '#features/needs-you/decisions.ts';
import { approveMerge } from '#features/needs-you/decisions.ts';
import type { Refusal } from './post-refusals.ts';
import { postRefusals } from './post-refusals.ts';
import type { Heads, People } from './who-approved.ts';
import { whoApproved } from './who-approved.ts';

export type LookParts = Deps & People & { hostFor: (run: Run) => Promise<CodeHost> };

/** Reviews come oldest first, and a later verdict replaces an earlier one. */
function standingApprovals(reviews: Review[]): Review[] {
  const latest = new Map(reviews.map((review) => [review.reviewerId, review]));
  return [...latest.values()].filter((review) => review.verdict === 'approved');
}

/** Why the review does not count, or null once the approval is recorded. */
async function tryApproval(
  parts: LookParts,
  on: { run: Run; evidence: EvidenceLog; patchId: string; heads: Heads },
  review: Review,
): Promise<string | null> {
  const found = await whoApproved(parts, on.heads, review);
  if ('why' in found) return found.why;
  const { run, evidence, patchId: value } = on;
  try {
    const by = { email: found.email, from: 'GitHub' as const };
    await approveMerge(parts, { run, evidence, value, text: '', ...by });
    return null;
  } catch (error) {
    if (error instanceof NotAllowed) return error.message;
    throw error;
  }
}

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
  const refusals: Refusal[] = [];
  try {
    for (const review of approvals) {
      const why = await tryApproval(parts, on, review);
      if (why === null) return;
      refusals.push({ review, why });
    }
  } catch (error) {
    if (error instanceof StaleRun) return;
    throw error;
  }
  await postRefusals(host, evidence, opened.number, refusals);
}
