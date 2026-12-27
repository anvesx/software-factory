/** What steps leave for later steps. Records are added, never changed; the latest of a kind counts. */
import type { SignedRecord } from '../ports/guards/signer.ts';
import type { PlanStudy } from './plan-study.ts';

export type TestFile = { path: string; content: string };
/** Plans made before V1-097 have no `study`. */
export type Plan = { summary: string; steps: string[]; paths: string[]; study?: PlanStudy };
/** `names` are the exact test names. A test counts only when the runner reports it by name. */
export type TestSet = { worker: string; files: TestFile[]; names: string[] };
/** `forPlan` counts the run's plans from 1. A step that starts again keeps tests of the same plan. */
export type SavedTests = TestSet & { forPlan?: number };
export type CheckResult = { name: string; passed: boolean; detail: string };

/** `planHash` covers the plan and both test sets, so editing any of them cancels the approval. */
export type PlanApproval = { runId: string; approver: string; planHash: string };
export type VerifyResult = { runId: string; base: string; tree: string; passed: boolean };
/** `patchId` names the change itself. It survives a clean move onto a newer main. */
export type MergeApproval = { runId: string; approver: string; patchId: string };

/**
 * `tree` is git's fingerprint of every file. It stays the same when the commit is rebuilt elsewhere.
 * The commit itself lives in the run's `build` room.
 */
export type Patch = { base: string; commit: string; tree: string; patchId: string; worker: string };

export type EvidenceMap = {
  'screen-result': { textHash: string };
  /** A person's answer to the questions a step asked. */
  answer: { author: string; text: string };
  intent: { goal: string; outOfScope: string[] };
  size: { filesExpected: number; maxAttempts: number };
  /** `base` is the main commit the whole run is built on. */
  diagnosis: { base: string; cause: string; files: string[] };
  plan: Plan;
  'visible-tests': SavedTests;
  'hidden-tests': SavedTests;
  'plan-approval': SignedRecord<PlanApproval>;
  /** `planHash` is the plan the note is about. That plan can no longer be approved. */
  'plan-note': { author: string; text: string; planHash: string };
  /** A remark on one part of a plan. It changes nothing until someone asks for a new plan. */
  'plan-comment': {
    id: string;
    author: string;
    section: string;
    quote: string;
    text: string;
    planHash: string;
  };
  /** `author` is null when the agent speaks. */
  'plan-chat': { author: string | null; text: string; planHash: string };
  patch: Patch;
  'verify-result': SignedRecord<VerifyResult>;
  checks: CheckResult[];
  /** `base` is the main commit the pushed change sits on. */
  'pull-request': {
    number: number;
    url: string;
    headCommit: string;
    base: string;
    patchId: string;
  };
  review: { worker: string; patchId: string; blocks: boolean; findings: string[] };
  'merge-approval': SignedRecord<MergeApproval>;
  /** An approval on GitHub that did not count. The reason is told once. */
  'approval-refused': { reviewerId: number; commit: string; why: string };
  /** What the last failed check told the builder. Names and categories only. */
  feedback: { from: string; problems: string[] };
  merge: { commit: string };
  /** The plan with this hash is in the ticket's comments, as a file. */
  'plan-posted': { planHash: string };
  /** What a person told the builder, and which notes a builder has read. */
  'steer-note': { id: string; author: string; text: string; at: string };
  'steer-read': { ids: string[]; worker: string };
};

export type EvidenceKind = keyof EvidenceMap;

export interface EvidenceLog {
  add<K extends EvidenceKind>(kind: K, body: EvidenceMap[K]): Promise<void>;
  all<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K][]>;
  latest<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K] | null>;
}
