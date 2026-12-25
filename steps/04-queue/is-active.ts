/** Says whether a run takes one of this machine's places. */
import type { Run } from '#contracts/handoff/run.ts';
import { isRunState, RUN_STATES } from '#contracts/run-states/states.ts';

const FIRST = RUN_STATES.indexOf('queued');
const LAST = RUN_STATES.indexOf('trial');

export function isActive(run: Run): boolean {
  if (run.waitingFor !== null || !isRunState(run.state)) return false;
  const at = RUN_STATES.indexOf(run.state);
  return at >= FIRST && at <= LAST;
}
