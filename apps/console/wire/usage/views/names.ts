/** The names people already read for a run's state and for a step. */
import type { ConsoleStage } from '#contracts/api/console.ts';
import type { Stage } from '#contracts/ports/work/agent-calls.ts';
import type { AnyState, RunState } from '#contracts/run-states/states.ts';
import type { Stages } from '../../words/types.ts';

/** A copy of `features/runs/view/stages.ts`, which a browser cannot load. A test keeps them equal. */
export const STAGE_OF: Record<RunState, ConsoleStage> = {
  ...{ received: 'intake', screened: 'intake', checked: 'intake', sized: 'intake' },
  ...{ queued: 'spec', diagnosed: 'plan', planned: 'spec', specified: 'gate-plan' },
  ...{ approved: 'build', building: 'build', verifying: 'verify' },
  ...{ 'pr-open': 'review', 'in-review': 'review', merging: 'merge' },
  ...{ trial: 'watch', closed: 'watch' },
};

export function stepName(stage: Stage | null, stages: Stages): string {
  if (stage === null) return 'Outside a run';
  // Talking over a plan is part of the Plan step.
  const id = stage === 'plan-talk' ? 'plan' : STAGE_OF[stage];
  return stages[id]?.name ?? id;
}

export const STATE_WORDS: Record<AnyState, string> = {
  ...{ received: 'Received', screened: 'Screened', checked: 'Checked', sized: 'Sized' },
  ...{ queued: 'Queued', diagnosed: 'Diagnosed', planned: 'Planned', specified: 'Plan ready' },
  ...{ approved: 'Approved', building: 'Building', verifying: 'Verifying' },
  ...{ 'pr-open': 'Pull request open', 'in-review': 'In review', merging: 'Merging' },
  ...{ trial: 'Being watched', closed: 'Closed', 'needs-input': 'Needs an answer' },
  ...{ paused: 'Paused', 'pr-pending': 'Waiting to open a pull request' },
  ...{ failed: 'Failed', cancelled: 'Cancelled' },
};
