/** Settles a reserved Gemini call without hiding the answer if accounting is unavailable. */
import type { RealCost, Spending } from '#contracts/ports/guards/spending.ts';

export async function safeSettle(spending: Spending, id: string, cost: RealCost): Promise<void> {
  try {
    await spending.settle(id, cost);
  } catch {
    // The higher reserved amount remains counted when settlement is unavailable.
  }
}
