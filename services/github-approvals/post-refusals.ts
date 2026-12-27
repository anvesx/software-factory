/** Tells a reviewer once, on the pull request, why their approval did not count. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { CodeHost, Review } from '#contracts/ports/work/code-host.ts';

export type Refusal = { review: Review; why: string };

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
