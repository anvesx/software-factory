/** What Gemini calls cost, summed the same way in every query of this folder. */
import type { Cost } from '#contracts/ports/accounts/usage.ts';

/** Sums over `gemini_calls`. It counts ids, so a question no call answered adds nothing. */
export const COST_COLUMNS = `
  coalesce(sum(micros), 0) as micros,
  coalesce(sum(micros) filter (where not settled), 0) as "estimatedMicros",
  coalesce(sum(input_tokens), 0) as "inputTokens",
  coalesce(sum(output_tokens), 0) as "outputTokens",
  count(gemini_calls.id) filter (where input_tokens is null) as "callsWithoutTokens"`;

/** Postgres sends big numbers as text. Null when the row had no calls to sum. */
export type CostRow = { [K in keyof Cost]: string | null };

export function toCost(row: CostRow): Cost {
  return {
    micros: Number(row.micros),
    estimatedMicros: Number(row.estimatedMicros),
    inputTokens: Number(row.inputTokens),
    outputTokens: Number(row.outputTokens),
    callsWithoutTokens: Number(row.callsWithoutTokens),
  };
}
