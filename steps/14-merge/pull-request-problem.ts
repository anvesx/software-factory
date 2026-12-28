/** Says why a pull request may no longer be merged for its run, or null when it still may. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { StepResult } from '#contracts/handoff/step.ts';
import type { PullRequest } from '#contracts/ports/work/code-host.ts';

/** Checked even when merged because another person's content must never count as this run's. */
export function pullRequestProblem(
  pr: PullRequest,
  record: EvidenceMap['pull-request'],
  parentBranch: string,
): StepResult | null {
  if (pr.headCommit !== record.headCommit) {
    return { kind: 'needs-access', what: `Someone else pushed to ${pr.url}` };
  }
  if (pr.base !== parentBranch) {
    return { kind: 'needs-access', what: `${pr.url} no longer targets ${parentBranch}` };
  }
  if (pr.state === 'closed') return { kind: 'needs-access', what: `${pr.url} was closed` };
  return null;
}
