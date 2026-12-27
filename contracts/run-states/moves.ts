/** Which moves between states are legal. The step runner asks here before it saves any move. */
import type { AnyState, RunState } from './states.ts';
import { isFinal, isRunState, RUN_STATES } from './states.ts';

/** Work that fails a check goes back to the state whose work caused it, never to the start. */
const SEND_BACK: Partial<Record<RunState, readonly RunState[]>> = {
  specified: ['diagnosed', 'planned'],
  verifying: ['building'],
  'pr-open': ['building'],
  'in-review': ['building'],
  merging: ['building', 'verifying'],
};

/** `resumeState` is the state a run left when it took a side exit. It may only return there. */
export function canMove(from: AnyState, to: AnyState, resumeState: RunState | null): boolean {
  if (isFinal(from)) return false;
  if (!isRunState(from)) return to === resumeState || to === 'cancelled';
  if (!isRunState(to)) return true;
  return to === nextState(from) || (SEND_BACK[from]?.includes(to) ?? false);
}

export function nextState(state: RunState): RunState | null {
  return RUN_STATES[RUN_STATES.indexOf(state) + 1] ?? null;
}
