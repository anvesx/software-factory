/** Reads usage from the server. An answer for an earlier choice is dropped. */
import type { RunCallsView, UsageView } from '#contracts/api/usage.ts';
import { Refusal } from '../accounts/api.ts';
import { signedOut } from '../accounts/refusal.ts';
import type { Wire } from '../page.ts';
import type { UsageState } from './state.ts';

type Answer<T> = { keep(answer: T): void; fail(why: string): void };

export type UsageReads = ReturnType<typeof usageReads>;

export function usageReads(wire: Wire, state: UsageState) {
  const view = latestOnly(wire);
  const calls = latestOnly(wire);
  return {
    load: () => {
      state.failed = null;
      return view<UsageView>(`/api/usage?days=${state.days}`, {
        keep: (answer) => Object.assign(state, { view: answer }),
        fail: (failed) => Object.assign(state, { failed }),
      });
    },
    loadCalls: (runId: string) => {
      Object.assign(state, { calls: null, callsFailed: null });
      return calls<RunCallsView>(`/api/usage/runs/${encodeURIComponent(runId)}`, {
        keep: (answer) => Object.assign(state, { calls: answer.calls }),
        fail: (callsFailed) => Object.assign(state, { callsFailed }),
      });
    },
  };
}

/** Numbers each question, so a slow answer never replaces the answer to a newer one. */
function latestOnly(wire: Wire) {
  let last = 0;
  return <T>(path: string, answer: Answer<T>) => {
    const mine = ++last;
    const ifNewest = (act: () => void) => {
      if (mine !== last) return;
      act();
      wire.app.paint();
    };
    return wire.api.get<T>(path).then(
      (got) => ifNewest(() => answer.keep(got)),
      (error: unknown) => ifNewest(() => refused(wire, error, answer.fail)),
    );
  };
}

function refused(wire: Wire, error: unknown, fail: (why: string) => void): void {
  if (!(error instanceof Refusal)) throw error;
  if (error.status === 401) signedOut(wire, 'Your session ended. Sign in again.');
  else fail(error.message);
}
