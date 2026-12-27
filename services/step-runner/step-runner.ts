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
  const { store, customerId, maxAttempts, world } = deps;
  const busy = new Map<string, Promise<void>>();

  async function advance(runId: string): Promise<void> {
    // Read again: the listed copy may be older than a step that has just finished.
    const run = await store.get(runId);
    if (!run) return;

    // Nothing to do for a run that has ended, stands aside or waits for a person.
    if (!isRunState(run.state) || isFinal(run.state)) return;
    if (run.waitingFor !== null && run.waitingFor !== 'slot') return;

    try {
      const { tickets, repo, steps } = await world(run);
      const step = steps[run.state] ?? null;
      if (!step) return;

      const context = {
        run,
        ticket: await tickets.get(run.ticketId),
        repo,
        evidence: store.evidence(run),
      };
      const result = await runStep(step, context);
      await applyResult({ store, tickets, maxAttempts }, run, result);
    } catch (error) {
      if (error instanceof StaleRun) throw error;
      const note = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
      await moveRun(store, run, { to: 'paused', actor: 'factory', note });
    }
  }

  // A stale save means a person moved the run meanwhile, so the step's result is dropped.
  const report = (error: unknown) => {
    if (!(error instanceof StaleRun)) console.error(error);
  };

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
