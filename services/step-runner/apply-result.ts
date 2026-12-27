/** The one place that turns a step's answer into a move. */
import type { Run } from '#contracts/handoff/run.ts';
import type { StepResult } from '#contracts/handoff/step.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { nextState } from '#contracts/run-states/moves.ts';
import type { RunState } from '#contracts/run-states/states.ts';
import { moveRun } from '#packages/run-moves/move.ts';

type Deps = { store: RunStore; tickets: TicketSource; maxAttempts: number };

export async function applyResult(
  deps: Deps,
  run: Run & { state: RunState },
  result: StepResult,
): Promise<void> {
  const { store } = deps;
  switch (result.kind) {
    case 'done':
      await finishStep(store, run, result.note);
      return;
    case 'wait':
      if (result.waitingFor === run.waitingFor) return;
      await moveRun(store, run, {
        to: run.state,
        waitingFor: result.waitingFor,
        actor: 'factory',
        note: result.note,
      });
      return;
    case 'needs-decision':
      await moveRun(store, run, {
        to: 'needs-input',
        waitingFor: 'answer',
        actor: 'factory',
        note: result.questions.join('\n'),
      });
      return;
    case 'needs-access':
      await moveRun(store, run, { to: 'paused', actor: 'factory', note: result.what });
      return;
    case 'failed':
      await handleFailed(deps, run, result);
      return;
  }
}

async function finishStep(
  store: RunStore,
  run: Run & { state: RunState },
  note: string,
): Promise<void> {
  const to = nextState(run.state);
  if (!to) throw new Error('The closed state has no step result');
  await moveRun(store, run, { to, actor: 'factory', note });
}

async function handleFailed(
  deps: Deps,
  run: Run,
  result: Extract<StepResult, { kind: 'failed' }>,
): Promise<void> {
  const { maxAttempts, store } = deps;
  const { reason, sendBackTo } = result;
  if (!sendBackTo) {
    await failRun(deps, run, reason);
    return;
  }
  const attempt = sendBackTo === 'building' ? run.attempt + 1 : run.attempt;
  if (attempt > maxAttempts) {
    await failRun(deps, run, `${reason} (all ${maxAttempts} attempts used)`);
    return;
  }
  await moveRun(store, run, { to: sendBackTo, attempt, actor: 'factory', note: reason });
}

async function failRun(deps: Deps, run: Run, reason: string): Promise<void> {
  await moveRun(deps.store, run, { to: 'failed', actor: 'factory', note: reason });
  await deps.tickets.comment(run.ticketId, 'factory', reason).catch(console.error);
}
