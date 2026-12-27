/** Holds the run until a person has approved this exact plan and its tests. Nothing is built before. */
import type { Step } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { approvedPlan } from '#packages/proofs/proofs.ts';

export function approveStep({ signer }: { signer: Signer }): Step {
  return async ({ run, evidence }) => {
    const current = await planHash(evidence);
    if (current === null) {
      throw new Error('The approve step needs plan, visible-tests and hidden-tests evidence');
    }

    const note = await evidence.latest('plan-note');
    if (note?.planHash === current) {
      const reason = `${note.author} left a note on the plan`;
      return { kind: 'failed', reason, sendBackTo: 'diagnosed' };
    }

    const approval = await approvedPlan({ runId: run.id, evidence, signer });
    if (approval) return { kind: 'done', note: `${approval.approver} approved the plan` };

    return { kind: 'wait', waitingFor: 'plan-approval', note: 'The plan needs an approval' };
  };
}
