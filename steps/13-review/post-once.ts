/** Tells the pull request what the reviewer said, once for each review. */
import type { EvidenceLog, EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';

/** Marked only after the code host took it, so a comment that failed is posted by the next run. */
export async function postOnce(
  codeHost: CodeHost,
  evidence: EvidenceLog,
  review: EvidenceMap['review'],
): Promise<void> {
  const { patchId, worker } = review;
  const nth = (await evidence.all('review')).filter((one) => one.patchId === patchId).length;
  const posted = await evidence.all('review-posted');
  if (posted.some((one) => one.patchId === patchId && one.nth === nth)) return;
  const pull = await evidence.latest('pull-request');
  if (!pull) throw new Error('Missing evidence: pull-request');

  const lines = review.findings.map((finding) => `- ${finding}`).join('\n');
  const head = `Review by ${worker}: ${review.blocks ? 'blocks the change' : 'does not block'}`;
  await codeHost.comment(pull.number, `${head}\n\n${lines || 'No findings.'}`);
  await evidence.add('review-posted', { patchId, nth });
}
