/** The engine: finds runs that can move, runs their step, and saves what came out. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Step } from '#contracts/handoff/step.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { StaleRun } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import { isFinal, isRunState } from '#contracts/run-states/states.ts';
import { moveRun } from '#packages/run-moves/move.ts';
import { applyResult } from './apply-result.ts';
import { runStep } from './run-step.ts';

export type RunnerDeps = {
  store: RunStore;
  customerId: string;
  maxAttempts: number;
  world: (
    run: Run,
  ) => Promise<{ tickets: TicketSource; repo: RepoProfile; steps: Record<RunState, Step | null> }>;
};

export function stepRunner(deps: RunnerDeps): { tick(): Promise<void>; idle(): Promise<void> } {
  const { store, customerId } = deps;
  const busy = new Map<string, Promise<void>>();

  async function advance(runId: string): Promise<void> {
    const run = await store.get(runId);
    if (!run || !canAdvance(run)) return;
    try {
      await executeStep(deps, run);
    } catch (error) {
      await pauseRun(store, run, error);
    }
  }

  return {
    async tick() {
      for (const run of await store.list(customerId)) {
        if (busy.has(run.id)) continue;
        const work = advance(run.id).catch(report);
        busy.set(
          run.id,
          work.finally(() => busy.delete(run.id)),
        );
      }
    },
    async idle() {
      while (busy.size > 0) await Promise.all(busy.values());
    },
  };
}

function canAdvance(run: Run): run is Run & { state: RunState } {
  if (!isRunState(run.state) || isFinal(run.state)) return false;
  return run.waitingFor === null || run.waitingFor === 'slot';
}

async function executeStep(deps: RunnerDeps, run: Run & { state: RunState }): Promise<void> {
  const { store, maxAttempts, world } = deps;
  const { tickets, repo, steps } = await world(run);
  const step = steps[run.state] ?? null;
  if (!step) return;

  const ticket = await tickets.get(run.ticketId);
  const evidence = store.evidence(run);
  const result = await runStep(step, { run, ticket, repo, evidence });
  await applyResult({ store, tickets, maxAttempts }, run, result);
}

async function pauseRun(store: RunStore, run: Run, error: unknown): Promise<void> {
  if (error instanceof StaleRun) throw error;
  const note = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
  await moveRun(store, run, { to: 'paused', actor: 'factory', note });
}

function report(error: unknown): void {
  if (!(error instanceof StaleRun)) console.error(error);
}
