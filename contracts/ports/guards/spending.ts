/** The record of what Gemini costs. Money is in micros: whole millionths of a US dollar. */

/** Setting `callMicros` aside would pass the limit for today. Its message is shown to people. */
export class DailyLimitReached extends Error {
  override name = 'DailyLimitReached';

  constructor(limitMicros: number, usedMicros: number, callMicros: number) {
    super(
      `The Gemini limit of ${dollars(limitMicros)} for today (UTC) is reached: ` +
        `${dollars(usedMicros)} is used or set aside, and this call could cost ${dollars(callMicros)}. ` +
        'Wait until 00:00 UTC, or raise GEMINI_DAILY_LIMIT_USD in factory.env and restart.',
    );
  }
}

export interface Spending {
  /** Sets the most a call could cost aside and returns its id. Throws `DailyLimitReached`. */
  reserve(call: SpendingCall): Promise<string>;
  /** Replaces the amount set aside with the real cost. A second settle changes nothing. */
  settle(id: string, cost: RealCost): Promise<void>;
}

/** `callId` is the agent call this belongs to. An id that was never saved is refused. */
type SpendingCall = { model: string; micros: number; callId: string | null };
export type RealCost = { micros: number; inputTokens: number; outputTokens: number };

function dollars(micros: number): string {
  return `$${(micros / 1_000_000).toFixed(2)}`;
}
