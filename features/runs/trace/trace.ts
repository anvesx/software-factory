/** Assembles a bounded run trace from the run record, evidence, events and call ledger. */

import type { TraceView } from '#contracts/api/trace.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Usage } from '#contracts/ports/accounts/usage.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { runStatus } from '#packages/run-status/index.ts';
import { stageViews, withStages } from '../view/timeline.ts';
import type { Viewer } from './calls.ts';
import { callsFor } from './calls.ts';
import { estimateFor } from './estimate.ts';
import { contextFor, factsFor } from './facts.ts';

export async function traceOf(
  deps: { store: RunStore; usage: Usage; customerId: string; now: () => Date },
  viewer: Viewer,
  run: Run,
): Promise<TraceView> {
  const evidence = deps.store.evidence(run);
  const [events, calls, facts, context] = await Promise.all([
    deps.store.events(run.id),
    deps.usage.calls(deps.customerId, run.id),
    factsFor(evidence),
    contextFor(evidence, run.repo),
  ]);
  const moments = withStages(events);
  const stages = stageViews(moments);
  const current = moments.at(-1)?.stage ?? 'intake';
  const status = runStatus(run);
  const grouped = await callsFor(viewer, evidence, calls ?? []);
  const estimate = await estimateFor(deps, run, current, status);
  return {
    runId: run.id,
    version: run.version,
    status,
    current,
    now: deps.now().toISOString(),
    estimate,
    stages: stages.map((stage) => ({
      ...stage,
      input: facts[stage.id]?.input ?? [],
      context: (context as Partial<Record<typeof stage.id, typeof context.spec>>)[stage.id] ?? [],
      output: facts[stage.id]?.output ?? [],
      calls: grouped.get(stage.id) ?? [],
    })),
  };
}
