/** The one place that turns a step's answer into a move. */
import type { Run } from '#contracts/handoff/run.ts';
import type { StepResult } from '#contracts/handoff/step.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { nextState } from '#contracts/run-states/moves.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import type { Move } from '#packages/run-moves/move.ts';
import { moveRun } from '#packages/run-moves/move.ts';

type Deps = { store: RunStore; tickets: TicketSource; maxAttempts: number };

export async function applyResult(deps: Deps, run: Run, result: StepResult): Promise<void> {
  const { store, tickets, maxAttempts } = deps;
  const move = (change: Omit<Move, 'actor'>) =>
    moveRun(store, run, { ...change, actor: 'factory' });
  const fail = async (reason: string) => {
    await move({ to: 'failed', note: reason });
    // The run has already failed, so a lost comment can only be logged.
    await tickets.comment(run.ticketId, 'factory', reason).catch(console.error);
  };

  switch (result.kind) {
    case 'done':
      await move({ to: nextState(run.state as RunState) as RunState, note: result.note });
      return;
    case 'wait':
      if (result.waitingFor === run.waitingFor) return;
      await move({ to: run.state, waitingFor: result.waitingFor, note: result.note });
      return;
    case 'needs-decision': {
      const note = result.questions.join('\n');
      await move({ to: 'needs-input', waitingFor: 'answer', note });
      return;
    }
    case 'needs-access':
      await move({ to: 'paused', note: result.what });
      return;
    case 'failed': {
      const { reason, sendBackTo } = result;
      if (!sendBackTo) return fail(reason);
      const attempt = sendBackTo === 'building' ? run.attempt + 1 : run.attempt;
      if (attempt > maxAttempts) return fail(`${reason} (all ${maxAttempts} attempts used)`);
      await move({ to: sendBackTo, attempt, note: reason });
    }
  }
}
