/** Ticks the step runner once a second, and stops it without cutting a step short too soon. */
import { setTimeout as sleep } from 'node:timers/promises';
import { stepRunner } from '#services/step-runner/step-runner.ts';
import type { Parts } from './parts.ts';
import { steps } from './steps.ts';

const TICK = 1000;
const LONGEST_WAIT = 10_000;

/** Returns the way to stop it: no new steps, then a short wait for the ones that are running. */
export function startRunner(parts: Parts) {
  const { settings, store, customerId } = parts;
  const runner = stepRunner({
    store,
    customerId,
    maxAttempts: settings.maxAttempts,
    world: async (run) => {
      if (!run.ownerId) throw new Error('This run has no owner');
      const full = await parts.worlds.full(run.ownerId);
      return { tickets: full.tickets, repo: full.repo, steps: steps({ ...parts, ...full }) };
    },
  });
  let last = Promise.resolve();
  const timer = setInterval(() => {
    last = runner.tick().catch((error) => console.error(error));
  }, TICK);
  return async () => {
    clearInterval(timer);
    const finished = last.then(() => runner.idle());
    await Promise.race([finished, sleep(LONGEST_WAIT, undefined, { ref: false })]);
  };
}
