/** The last gate merges the exact approved change on the main commit where it was tested. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import type { Step, StepContext, StepResult } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { CodeHost, PullRequest } from '#contracts/ports/work/code-host.ts';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { approvedMerge, approvedPlan, verifiedPatch } from '#packages/proofs/proofs.ts';
import { holdsTree } from './holds-tree.ts';
import { moveOntoMain } from './move-onto-main.ts';

type Deps = { codeHost: CodeHost; signer: Signer; tickets: TicketSource; workDir: string };

export function mergeStep(deps: Deps): Step {
  return async (context) => {
    if (await context.evidence.latest('merge')) return close(deps, context);
    const { patch, record } = await proven(deps.signer, context);
    const pr = await deps.codeHost.getPullRequest(record.number);
    const refused = pullRequestProblem(pr, record);
    if (refused) return refused;
    const main = await deps.codeHost.mainCommit();
    const merged = await mergeCurrent(deps, context, { patch, pr, main });
    if (merged) return merged;
    return moveOntoMain(deps, context, patch);
  };
}

/** Checked even when merged because another person's content must never count as this run's. */
function pullRequestProblem(
  pr: PullRequest,
  record: EvidenceMap['pull-request'],
): StepResult | null {
  if (pr.headCommit !== record.headCommit) {
    return { kind: 'needs-access', what: `Someone else pushed to ${pr.url}` };
  }
  if (pr.state === 'closed') return { kind: 'needs-access', what: `${pr.url} was closed` };
  return null;
}

async function mergeCurrent(
  deps: Deps,
  context: StepContext,
  { patch, pr, main }: { patch: Patch; pr: PullRequest; main: string },
): Promise<StepResult | null> {
  if (pr.state !== 'merged' && main !== patch.base) return null;
  // The unsigned pull-request record proves nothing about the files.
  if (!(await holdsTree(deps, context, pr.headCommit, patch.tree))) {
    return { kind: 'needs-access', what: `${pr.url} does not hold the verified files` };
  }
  try {
    const commit = await deps.codeHost.merge(pr.number, pr.headCommit);
    await context.evidence.add('merge', { commit });
    return close(deps, context);
  } catch (error) {
    if (!(error instanceof HeadMoved)) throw error;
    return null;
  }
}

async function proven(signer: Signer, { run, evidence }: StepContext) {
  const of = { runId: run.id, evidence, signer };
  if (!(await approvedPlan(of))) throw new Error('Merge needs a valid plan-approval');
  const patch = await verifiedPatch(of);
  if (!patch) throw new Error('Merge needs a passing verify-result for the latest patch');
  if (!(await approvedMerge(of))) throw new Error('Merge needs a valid merge-approval');
  const record = await evidence.latest('pull-request');
  if (record?.patchId !== patch.patchId) {
    throw new Error('Merge needs a pull-request record for the approved patch');
  }
  return { patch, record };
}

async function close({ tickets }: Deps, { ticket }: StepContext): Promise<StepResult> {
  await tickets.close(ticket.id);
  return { kind: 'done', note: 'Merged and closed the ticket' };
}
