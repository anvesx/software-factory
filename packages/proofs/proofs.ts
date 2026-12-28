/** Answers "is this really approved or verified?" from signed records alone. Every step that acts on one asks here. */
import type { EvidenceLog, MergeApproval, PlanApproval } from '#contracts/handoff/evidence.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import type { SignedRecord, Signer } from '#contracts/ports/guards/signer.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';

type Case = { runId: string; evidence: EvidenceLog; signer: Signer };

/** Null when the plan or a test changed after the approval. */
export async function approvedPlan(of: Case): Promise<PlanApproval | null> {
  const approval = await trusted(of, await of.evidence.latest('plan-approval'));
  const current = await planHash(of.evidence);
  return approval && current !== null && approval.planHash === current ? approval : null;
}

/** The payload, only when the signature holds and the record belongs to this run. */
async function trusted<T extends { runId: string }>(
  { runId, signer }: Case,
  record: SignedRecord<T> | null,
): Promise<T | null> {
  if (!record || record.payload.runId !== runId) return null;
  return (await signer.verify(record)) ? record.payload : null;
}

/** The latest patch, only when exactly these files passed on exactly this base. */
export async function verifiedPatch(of: Case): Promise<Patch | null> {
  const patch = await of.evidence.latest('patch');
  const result = await trusted(of, await of.evidence.latest('verify-result'));
  const matches =
    patch && result?.passed && result.tree === patch.tree && result.base === patch.base;
  return matches ? patch : null;
}

/** Null when the change itself differs from the one the person approved. */
export async function approvedMerge(of: Case): Promise<MergeApproval | null> {
  const patch = await of.evidence.latest('patch');
  const approval = await trusted(of, await of.evidence.latest('merge-approval'));
  return patch && approval?.patchId === patch.patchId ? approval : null;
}
