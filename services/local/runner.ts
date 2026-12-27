/** Ticks the step runner once a second, and stops it without cutting a step short too soon. */
import { setTimeout as sleep } from 'node:timers/promises';
import { planPoster } from '#services/plan-post/plan-post.ts';
import { stepRunner } from '#services/step-runner/step-runner.ts';
import type { Parts } from './parts.ts';
import { startAnswerer, worldOf } from './plan-talk.ts';
import { steps } from './steps.ts';

const TICK = 1000;
const LONGEST_WAIT = 10_000;

/** Returns the way to stop it: no new steps, then a short wait for the ones that are running. */
export function startRunner(parts: Parts, origin: string) {
  const { settings, store, customerId } = parts;
  const runner = stepRunner({
    store,
    customerId,
    maxAttempts: settings.maxAttempts,
    world: async (run) => {
      const full = await worldOf(parts, run);
      return { tickets: full.tickets, repo: full.repo, steps: steps({ ...parts, ...full }) };
    },
  });
  const poster = planPoster({
    store,
    customerId,
    tickets: async (run) => (await worldOf(parts, run)).tickets,
    pageOf: (run) => `${origin}/plan.html?run=${run.id}`,
    now: Date.now,
    log: (line) => console.error(line),
  });
  const answerer = startAnswerer(parts);
  let lastRunner = Promise.resolve();
  let lastPoster = Promise.resolve();
  const timer = setInterval(() => {
    lastRunner = runner.tick().catch((error) => console.error(error));
    lastPoster = poster.tick();
    void answerer.tick();
  }, TICK);
  return async () => {
    clearInterval(timer);
    const finished = Promise.all([
      lastRunner.then(() => runner.idle()),
      lastPoster,
      answerer.idle(),
    ]);
    await Promise.race([finished, sleep(LONGEST_WAIT, undefined, { ref: false })]);
  };
}
