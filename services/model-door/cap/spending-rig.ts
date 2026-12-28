/** Test set-up: a spending record in memory that shows every call and what it was counted as. */
import type { Spending } from '#contracts/ports/guards/spending.ts';
import { DailyLimitReached } from '#contracts/ports/guards/spending.ts';

type Counted = {
  model: string;
  callId: string | null;
  held: number;
  real: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
};

export function memorySpending(limitMicros = Number.MAX_SAFE_INTEGER) {
  const calls: Counted[] = [];
  const refused: string[] = [];
  const used = () => calls.reduce((sum, one) => sum + (one.real ?? one.held), 0);
  const spending: Spending = {
    reserve: async ({ model, micros, callId }) => {
      if (used() + micros > limitMicros) {
        refused.push(model);
        throw new DailyLimitReached(limitMicros, used(), micros);
      }
      calls.push({
        model,
        callId,
        held: micros,
        real: null,
        inputTokens: null,
        outputTokens: null,
      });
      return String(calls.length - 1);
    },
    settle: async (id, cost) => {
      const call = calls[Number(id)];
      if (call) {
        call.real = cost.micros;
        call.inputTokens = cost.inputTokens;
        call.outputTokens = cost.outputTokens;
      }
    },
  };
  return { ...spending, calls, refused, used };
}
