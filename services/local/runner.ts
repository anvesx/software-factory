/** Ticks the step runner once a second, and stops it without cutting a step short too soon. */
import { setTimeout as sleep } from 'node:timers/promises';
import { planPoster } from '#services/plan-post/plan-post.ts';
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
  const poster = planPoster({
    store,
    customerId,
    tickets: async (run) => {
      if (!run.ownerId) throw new Error('This run has no owner');
      return (await parts.worlds.full(run.ownerId)).tickets;
    },
    now: Date.now,
    log: (line) => console.error(line),
  });
  let lastRunner = Promise.resolve();
  let lastPoster = Promise.resolve();
  const timer = setInterval(() => {
    lastRunner = runner.tick().catch((error) => console.error(error));
    lastPoster = poster.tick();
  }, TICK);
  return async () => {
    clearInterval(timer);
    const finished = Promise.all([lastRunner.then(() => runner.idle()), lastPoster]);
    await Promise.race([finished, sleep(LONGEST_WAIT, undefined, { ref: false })]);
  };
}
