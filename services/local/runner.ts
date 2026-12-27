/** Ticks the factory's jobs once a second, and stops them without cutting a step short too soon. */
import { setTimeout as sleep } from 'node:timers/promises';
import { tickingJobs } from './run-jobs.ts';
import type { Parts } from './worlds/parts.ts';

const TICK = 1000;
const LONGEST_WAIT = 10_000;

/** Returns the way to stop it: no new steps, then a short wait for the ones that are running. */
export function startRunner(parts: Parts, origin: string) {
  const jobs = tickingJobs(parts, origin);
  const timer = setInterval(jobs.tick, TICK);
  return async () => {
    clearInterval(timer);
    await Promise.race([jobs.idle(), sleep(LONGEST_WAIT, undefined, { ref: false })]);
  };
}
