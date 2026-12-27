/** What each decision checks, what it records, and where the run goes next. */
import { BadRequest } from '#contracts/api/http.ts';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Run, WaitingFor } from '#contracts/handoff/run.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { mayApproveMerge } from './people.ts';
import { typed, written } from './typed.ts';

export type Deps = { store: RunStore; signer: Signer };
export type Decision = {
  run: Run;
  evidence: EvidenceLog;
  email: string;
  value: unknown;
  text: unknown;
  from?: 'GitHub';
};

/** The person who asked may do this. A second person is needed for the merge. */
export async function approvePlan(deps: Deps, of: Decision): Promise<void> {
  const hash = await currentPlan(of);
  const approval = { runId: of.run.id, approver: of.email, planHash: hash };
  await of.evidence.add('plan-approval', await deps.signer.sign(approval));
  await endWait(deps, of, 'Plan approved');
}

async function currentPlan({ run, evidence, value }: Decision): Promise<string> {
  mustWait(run, 'plan-approval');
  const hash = await planHash(evidence);
  if (hash === null || value !== hash) throw new BadRequest('The plan changed, look again.');
  return hash;
}

function mustWait(run: Run, waitingFor: WaitingFor): void {
  if (run.waitingFor !== waitingFor) throw new BadRequest('This run is not waiting for that.');
}

/** Staying in the same state ends the wait, so the step runner picks the run up again. */
async function endWait({ store }: Deps, { run, email }: Decision, note: string): Promise<void> {
  await moveRun(store, run, { to: run.state, waitingFor: null, actor: email, note });
}

/** What a person types. The plan page joins many remarks into one note, so it has no such limit. */
export async function sendBackTyped(deps: Deps, of: Decision): Promise<void> {
  await sendBack(deps, { ...of, text: typed(of.text) });
}

export async function sendBack(deps: Deps, of: Decision): Promise<void> {
  const hash = await currentPlan(of);
  const note = { author: of.email, text: written(of.text), planHash: hash };
  await of.evidence.add('plan-note', note);
  await endWait(deps, of, 'Plan sent back');
}

export async function approveMerge(deps: Deps, of: Decision): Promise<void> {
  mustWait(of.run, 'merge-approval');
  const patchId = (await of.evidence.latest('patch'))?.patchId;
  if (!patchId || of.value !== patchId) throw new BadRequest('The change moved on, look again.');
  await mayApproveMerge(deps.store, of.run, of.evidence, of.email);
  const approval = { runId: of.run.id, approver: of.email, patchId };
  await of.evidence.add('merge-approval', await deps.signer.sign(approval));
  await endWait(deps, of, of.from === 'GitHub' ? 'Merge approved on GitHub' : 'Merge approved');
}

export async function answer(deps: Deps, of: Decision): Promise<void> {
  const { run, email } = of;
  if (run.state !== 'needs-input' || !run.resumeState) {
    throw new BadRequest('This run is not asking a question.');
  }
  const text = typed(of.text);
  await of.evidence.add('answer', { author: email, text });
  await moveRun(deps.store, run, { to: run.resumeState, actor: email, note: 'Question answered' });
}
