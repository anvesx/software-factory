/** Which buttons a run shows. They follow `state`, not `status`. */
import type { Action } from '#contracts/api/actions.ts';
import type { RunSummary } from '#contracts/api/console.ts';
import { isFinal, SIDE_EXITS } from '#contracts/run-states/states.ts';

const SIDES: readonly string[] = SIDE_EXITS;

export function canPause(run: RunSummary, allowed: Action[]): boolean {
  return allowed.includes('pause') && !SIDES.includes(run.state) && !isFinal(run.state);
}

export function canResume(run: RunSummary, allowed: Action[]): boolean {
  return allowed.includes('pause') && run.state === 'paused';
}

export function canStop(run: RunSummary, allowed: Action[]): boolean {
  return allowed.includes('stop') && !isFinal(run.state);
}

/** The action that approves what the run waits for, when this person may do it. */
export function reviewAction(run: RunSummary, allowed: Action[]) {
  if (run.waitingFor === 'plan-approval' && allowed.includes('approve-plan')) return 'approve-plan';
  if (run.waitingFor === 'merge-approval' && allowed.includes('approve-merge'))
    return 'approve-merge';
  return null;
}
