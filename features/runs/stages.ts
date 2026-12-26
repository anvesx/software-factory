/** Which console stage shows each state. The rows follow `docs/stages.md`. */
import type { ConsoleStage } from '#contracts/api/console.ts';
import type { RunState } from '#contracts/run-states/states.ts';

export const STAGE_OF: Record<RunState, ConsoleStage> = {
  received: 'intake',
  screened: 'intake',
  checked: 'intake',
  sized: 'intake',
  queued: 'spec',
  diagnosed: 'plan',
  planned: 'spec',
  specified: 'gate-plan',
  approved: 'build',
  building: 'build',
  verifying: 'verify',
  'pr-open': 'review',
  'in-review': 'review',
  merging: 'merge',
  trial: 'watch',
  // The console has no stage after watch. A closed run shows every stage as done.
  closed: 'watch',
};
