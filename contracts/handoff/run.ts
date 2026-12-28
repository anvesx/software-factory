/** One ticket's trip through the factory. Only the step runner changes it. */
import type { AnyState, RunState } from '../run-states/states.ts';

export type WaitingFor = 'plan-approval' | 'merge-approval' | 'slot' | 'answer' | null;

export type Run = {
  id: string;
  customerId: string;
  /** Whose Pulse and GitHub connections this run uses. Null: the ones in the start settings. */
  ownerId: string | null;
  ticketId: string;
  repo: string;
  /** GitHub's number for the repo: a repo can be renamed, this cannot. Null: runs from before it was kept. */
  repositoryId: number | null;
  /** The branch the work starts from and its pull request targets. Fixed when the run starts. */
  parentBranch: string;
  state: AnyState;
  resumeState: RunState | null;
  waitingFor: WaitingFor;
  /** Goes up by one on every save. A save with a stale version is refused. */
  version: number;
  /** How many times the build has been tried. */
  attempt: number;
  /** The factory commit this run started on. It keeps it to the end. */
  factoryVersion: string;
  updatedAt: string;
};
