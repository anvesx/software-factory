/** Step 04: holds a sized run until this machine has a free place. */
import type { Run } from '#contracts/handoff/run.ts';
import type { Step } from '#contracts/handoff/step.ts';
import { isActive } from './is-active.ts';

export class BadLimit extends Error {
  constructor(limit: number) {
    super(`The run limit must be 1 or more, not ${limit}`);
    this.name = 'BadLimit';
  }
}

function isOlder(other: Run, run: Run): boolean {
  if (other.updatedAt !== run.updatedAt) return other.updatedAt < run.updatedAt;
  return other.id < run.id;
}

export function queueStep(deps: { listRuns: () => Promise<Run[]>; limit: number }): Step {
  // Written this way so that NaN is refused too: it would hold every run for ever.
  if (!(deps.limit >= 1)) throw new BadLimit(deps.limit);
  return async ({ run }) => {
    const others = (await deps.listRuns()).filter((other) => other.id !== run.id);
    const ahead = others.filter(
      (other) => isActive(other) || (other.state === 'sized' && isOlder(other, run)),
    ).length;
    const note = `Runs ahead: ${ahead}`;
    if (ahead < deps.limit) return { kind: 'done', note };
    return { kind: 'wait', waitingFor: 'slot', note };
  };
}
