/** Tells a reviewer once, on the pull request, why their approval did not count. */

import { NotAllowed } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { CodeHost, Review } from '#contracts/ports/work/code-host.ts';
import type { Deps } from '#features/needs-you/decisions.ts';
import { approveMerge } from '#features/needs-you/decisions.ts';
import type { Heads, People } from './who-approved.ts';
import { whoApproved } from './who-approved.ts';

export type Refusal = { review: Review; why: string };
type ApprovalParts = Deps & People;
type ApprovalContext = { run: Run; evidence: EvidenceLog; patchId: string; heads: Heads };

export async function collectRefusals(
  parts: ApprovalParts,
  on: ApprovalContext,
  approvals: Review[],
): Promise<Refusal[] | null> {
  const refusals: Refusal[] = [];
  for (const review of approvals) {
    const why = await tryApproval(parts, on, review);
    if (why === null) return null;
    refusals.push({ review, why });
  }
  return refusals;
}

/** Why the review does not count, or null once the approval is recorded. */
async function tryApproval(
  parts: ApprovalParts,
  on: ApprovalContext,
  review: Review,
): Promise<string | null> {
  const found = await whoApproved(parts, on.heads, review);
  if ('why' in found) return found.why;
  const { run, evidence, patchId: value } = on;
  try {
    await approveMerge(parts, {
      run,
      evidence,
      value,
      text: '',
      email: found.email,
      from: 'GitHub',
    });
    return null;
  } catch (error) {
    if (error instanceof NotAllowed) return error.message;
    throw error;
  }
}

export async function postRefusals(
  host: CodeHost,
  evidence: EvidenceLog,
  number: number,
  refusals: Refusal[],
): Promise<void> {
  const told = await evidence.all('approval-refused');
  for (const { review, why } of refusals) {
    const { reviewerId, commit } = review;
    const same = told.some(
      (one) => one.reviewerId === reviewerId && one.commit === commit && one.why === why,
    );
    if (same) continue;
    // Recorded only after GitHub took the comment, so a failed one is tried again.
    await host.comment(number, `The approval from ${review.reviewer} does not count yet. ${why}`);
    await evidence.add('approval-refused', { reviewerId, commit, why });
  }
}
