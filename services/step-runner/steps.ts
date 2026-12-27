/** Default steps and fixed answers for the runner tests. */
import type { Step, StepResult } from '#contracts/handoff/step.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';

/** Every state's step: `received` screens, the others just finish, and `steps` wins. */
export function stepsWith(
  steps: Partial<Record<RunState, Step>> = {},
): Record<RunState, Step | null> {
  const screen: Step = async ({ ticket, evidence }) => {
    await evidence.add('screen-result', { textHash: ticketHash(ticket) });
    return { kind: 'done', note: 'screened' };
  };
  const all: Record<RunState, Step | null> = {
    received: screen,
    screened: done,
    checked: done,
    sized: done,
    queued: done,
    diagnosed: done,
    planned: done,
    specified: done,
    approved: done,
    building: done,
    verifying: done,
    'pr-open': done,
    'in-review': done,
    merging: done,
    trial: done,
    closed: null,
  };
  return { ...all, ...steps };
}

export async function done(): Promise<StepResult> {
  return { kind: 'done', note: 'ok' };
}

export function answer(result: StepResult): Step {
  return async () => result;
}
