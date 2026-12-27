/** The last gate: merges the exact change a person approved, on the main commit it was tested on. */
import type { Step, StepContext, StepResult } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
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
    // Checked even when merged: someone else's content must never be recorded as this run's.
    if (pr.headCommit !== record.headCommit) {
      return { kind: 'needs-access', what: `Someone else pushed to ${pr.url}` };
    }
    if (pr.state === 'closed') return { kind: 'needs-access', what: `${pr.url} was closed` };
    const main = await deps.codeHost.mainCommit();
    // Merging a merged pull request again gives its commit, which covers a crash before the record.
    if (pr.state === 'merged' || main === patch.base) {
      // The record is unsigned, so the commit it names proves nothing about the files.
      if (!(await holdsTree(deps, context, pr.headCommit, patch.tree))) {
        return { kind: 'needs-access', what: `${pr.url} does not hold the verified files` };
      }
      try {
        const commit = await deps.codeHost.merge(pr.number, pr.headCommit);
        await context.evidence.add('merge', { commit });
        return close(deps, context);
      } catch (error) {
        if (!(error instanceof HeadMoved)) throw error;
      }
    }
    return moveOntoMain(deps, context, patch);
  };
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
