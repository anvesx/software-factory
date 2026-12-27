/** The only way a run changes state. It refuses a move the map does not allow, then saves it. */
import type { Run, WaitingFor } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { canMove } from '#contracts/run-states/moves.ts';
import type { AnyState } from '#contracts/run-states/states.ts';
import { isRunState } from '#contracts/run-states/states.ts';

export type Move = {
  to: AnyState;
  actor: string;
  note: string;
  waitingFor?: WaitingFor;
  attempt?: number;
};

export class IllegalMove extends Error {
  constructor(run: Run, to: AnyState) {
    super(`Run ${run.id} may not go from ${run.state} to ${to}`);
    this.name = 'IllegalMove';
  }
}

export async function moveRun(store: RunStore, run: Run, move: Move): Promise<Run> {
  const stays = move.to === run.state;
  if (!stays && !canMove(run.state, move.to, run.resumeState)) throw new IllegalMove(run, move.to);
  const change = {
    state: move.to,
    resumeState: stays ? run.resumeState : resumeStateAfter(run, move.to),
    waitingFor: move.waitingFor ?? null,
    attempt: move.attempt ?? run.attempt,
  };
  return store.save(run, change, move.actor, move.note);
}

/** Leaving for a side exit remembers the state, so the run can come back to exactly there. */
function resumeStateAfter(run: Run, to: AnyState) {
  if (isRunState(to)) return null;
  return isRunState(run.state) ? run.state : run.resumeState;
}
