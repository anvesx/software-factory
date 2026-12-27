/** What a step receives and what it may answer. Plain code in the step runner picks the next state from the answer. */
import type { Ticket } from '../ports/work/ticket-source.ts';
import type { RunState } from '../run-states/states.ts';
import type { EvidenceLog } from './evidence.ts';
import type { RepoProfile } from './repo.ts';
import type { Run, WaitingFor } from './run.ts';

export type StepResult =
  | { kind: 'done'; note: string }
  /** Nothing is wrong and nothing runs: a person or a free slot must come first. */
  | { kind: 'wait'; waitingFor: NonNullable<WaitingFor>; note: string }
  | { kind: 'needs-decision'; questions: string[] }
  | { kind: 'needs-access'; what: string }
  /** With `sendBackTo` the run retries from that state. Without it the run ends as failed. */
  | { kind: 'failed'; reason: string; sendBackTo?: RunState };

export type StepContext = {
  run: Run;
  ticket: Ticket;
  repo: RepoProfile;
  evidence: EvidenceLog;
};

export type Step = (context: StepContext) => Promise<StepResult>;
