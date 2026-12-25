/** What steps leave for later steps. Records are added, never changed; the latest of a kind counts. */
import type { SignedRecord } from '../ports/signer.ts';

export type TestFile = { path: string; content: string };
export type Plan = { summary: string; steps: string[]; paths: string[] };
export type TestSet = { worker: string; files: TestFile[]; command: string[] };
export type CheckResult = { name: string; passed: boolean; detail: string };

/** `planHash` covers the plan and both test sets, so editing any of them cancels the approval. */
export type PlanApproval = { runId: string; approver: string; planHash: string };
export type VerifyResult = { runId: string; base: string; tree: string; passed: boolean };

export type EvidenceMap = {
  'screen-result': { textHash: string };
  intent: { goal: string; outOfScope: string[] };
  size: { filesExpected: number; maxAttempts: number };
  diagnosis: { cause: string; files: string[] };
  plan: Plan;
  'visible-tests': TestSet;
  'hidden-tests': TestSet;
  'plan-approval': SignedRecord<PlanApproval>;
  'plan-note': { author: string; text: string };
  /** `tree` is git's fingerprint of every file. It stays the same when the commit is rebuilt elsewhere. */
  patch: { base: string; commit: string; tree: string; worker: string };
  'verify-result': SignedRecord<VerifyResult>;
  checks: CheckResult[];
  'pull-request': { number: number; url: string; branch: string };
  review: { worker: string; blocks: boolean; findings: string[] };
  'merge-approval': { approver: string; commit: string };
  /** What the last failed check told the builder. Names and categories only. */
  feedback: { from: string; problems: string[] };
  merge: { commit: string };
};

export type EvidenceKind = keyof EvidenceMap;

export interface EvidenceLog {
  add<K extends EvidenceKind>(kind: K, body: EvidenceMap[K]): Promise<void>;
  all<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K][]>;
  latest<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K] | null>;
}
