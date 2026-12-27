/** A second model looks for what tests miss. It can stop a change. Only a person lets one through. */
import type { EvidenceLog, EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { approvedMerge } from '#packages/proofs/proofs.ts';
import { judge } from './judge.ts';

type Deps = {
  agent: Agent;
  reviewers: readonly Worker[];
  codeHost: CodeHost;
  signer: Signer;
  workDir: string;
};

async function newReview(
  deps: Deps,
  context: StepContext,
  patch: EvidenceMap['patch'],
): Promise<EvidenceMap['review']> {
  const worker = deps.reviewers.find((name) => name !== patch.worker);
  if (!worker) throw new Error(`No reviewer is left: ${patch.worker} built the change`);
  const plan = await context.evidence.latest('plan');
  if (!plan) throw new Error('Missing evidence: plan');
  const pull = await context.evidence.latest('pull-request');
  if (!pull) throw new Error('Missing evidence: pull-request');

  const verdict = await judge({ ...deps, worker, context, patch, plan });
  const review = { worker, patchId: patch.patchId, ...verdict };
  await context.evidence.add('review', review);
  const lines = review.findings.map((finding) => `- ${finding}`).join('\n');
  const head = `Review by ${worker}: ${review.blocks ? 'blocks the change' : 'does not block'}`;
  await deps.codeHost.comment(pull.number, `${head}\n\n${lines || 'No findings.'}`);
  return review;
}

/**
 * The review that already answers for this patch, if there is one. A block stands only until the
 * builder hands in the same patch again: it kept its change, so the reviewer looks once more.
 */
async function standing(evidence: EvidenceLog, patchId: string) {
  const reviews = (await evidence.all('review')).filter((one) => one.patchId === patchId);
  const builds = (await evidence.all('patch')).filter((one) => one.patchId === patchId);
  const blocks = reviews.filter((one) => one.blocks);
  const last = reviews.at(-1);
  return last?.blocks && builds.length > blocks.length ? undefined : last;
}

export function reviewStep(deps: Deps): Step {
  return async (context) => {
    const { run, evidence } = context;
    const patch = await evidence.latest('patch');
    if (!patch) throw new Error('Missing evidence: patch');

    const known = await standing(evidence, patch.patchId);
    const review = known ?? (await newReview(deps, context, patch));

    if (review.blocks) {
      await evidence.add('feedback', { from: 'review', problems: review.findings });
      return { kind: 'failed', reason: 'The review blocks the change', sendBackTo: 'building' };
    }
    if (await approvedMerge({ runId: run.id, evidence, signer: deps.signer })) {
      return { kind: 'done', note: 'A person approved the merge' };
    }
    return { kind: 'wait', waitingFor: 'merge-approval', note: 'A person must approve the merge' };
  };
}
