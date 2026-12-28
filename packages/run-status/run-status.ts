/** Maps internal run states to the one status the UI needs. */
import type { RunStatus } from '#contracts/api/console.ts';
import type { Run } from '#contracts/handoff/run.ts';

export function runStatus({ state, waitingFor }: Run): RunStatus {
  if (waitingFor === 'answer' || waitingFor?.endsWith('-approval')) return 'waiting';
  if (state === 'paused' || state === 'failed') return state;
  if (state === 'cancelled') return 'stopped';
  return state === 'closed' ? 'done' : 'working';
}
