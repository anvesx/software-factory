/** What a period's runs add up to. Plain sums, so they are tested without a database. */
import type { Cost, RunUsage } from '#contracts/ports/accounts/usage.ts';
import { isFinal } from '#contracts/run-states/states.ts';

/** Solved out of ended, from 0 to 1. Null when no run has ended. */
export function successRate(runs: RunUsage[]): number | null {
  const ended = solved(runs) + notSolved(runs);
  return ended === 0 ? null : solved(runs) / ended;
}

export function solved(runs: RunUsage[]): number {
  return runs.filter((run) => run.state === 'closed').length;
}

/** Runs that ended without being solved. Runs that go on count in neither. */
export function notSolved(runs: RunUsage[]): number {
  return runs.filter((run) => isFinal(run.state) && run.state !== 'closed').length;
}

/**
 * Failed runs cost money too, so a solved ticket carries its share of them.
 * Runs from before costs were saved show zero. Counting them would make a ticket look cheaper.
 */
export function microsPerSolved(runs: RunUsage[]): number | null {
  const solvedWithCost = solved(runs.filter((run) => run.micros > 0));
  if (solvedWithCost === 0) return null;
  return Math.round(sumCosts(runs).micros / solvedWithCost);
}

const NOTHING: Cost = {
  micros: 0,
  estimatedMicros: 0,
  inputTokens: 0,
  outputTokens: 0,
  callsWithoutTokens: 0,
};

export function sumCosts(costs: Cost[]): Cost {
  const sum = { ...NOTHING };
  const names = Object.keys(NOTHING) as (keyof Cost)[];
  for (const cost of costs) {
    for (const name of names) sum[name] += cost[name];
  }
  return sum;
}
