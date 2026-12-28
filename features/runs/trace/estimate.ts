/** Estimates one active stage from recently closed runs, caching by customer and stage. */

import type { ConsoleStage, RunStatus } from '#contracts/api/console.ts';
import type { Estimate } from '#contracts/api/trace.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { isRunState } from '#contracts/run-states/states.ts';
import { withStages } from '../view/timeline.ts';

const CACHE_MS = 60_000;
const NONE = new Set(['gate-plan', 'gate-merge', 'watch']);
const cache = new Map<string, { until: number; value: number[] }>();

export async function estimateFor(
  deps: { store: RunStore; customerId: string; now: () => Date },
  run: Run,
  stage: ConsoleStage,
  status: RunStatus,
): Promise<Estimate | null> {
  if (status !== 'working' || NONE.has(stage)) return null;
  const values = await samplesFor(deps, stage);
  if (values.length < 3) return null;
  const typicalSeconds = median(values);
  return typicalSeconds > 0
    ? {
        typicalSeconds,
        spentSeconds: await spent(deps.store, run, stage, deps.now),
        samples: values.length,
      }
    : null;
}

async function samplesFor(
  { store, customerId, now }: { store: RunStore; customerId: string; now: () => Date },
  stage: ConsoleStage,
): Promise<number[]> {
  const key = `${customerId}:${stage}`;
  const current = cache.get(key);
  if (current && current.until > now().getTime()) return current.value;
  const closed = (await store.list(customerId)).filter((run) => run.state === 'closed').slice(-20);
  const values = (await Promise.all(closed.map((run) => spent(store, run, stage)))).filter(
    (value) => value > 0,
  );
  cache.set(key, { until: now().getTime() + CACHE_MS, value: values });
  return values;
}

async function spent(
  store: RunStore,
  run: Run,
  stage: ConsoleStage,
  now?: () => Date,
): Promise<number> {
  const moments = withStages(await store.events(run.id));
  return moments.reduce(
    (total, moment, index) =>
      total +
      seconds(
        moment.stage === stage && isRunState(moment.to) ? moment.at : null,
        moments[index + 1]?.at ?? (now ? now().toISOString() : null),
      ),
    0,
  );
}

function seconds(from: string | null, to: string | null): number {
  return from && to ? Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 1000)) : 0;
}

function median(values: number[]): number {
  const ordered = [...values].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  const high = ordered[middle] ?? 0;
  if (ordered.length % 2) return high;
  return Math.round(((ordered[middle - 1] ?? 0) + high) / 2);
}
