/** How usage numbers read. Money arrives in micros: millionths of a US dollar. */
import type { Cost } from '#contracts/ports/accounts/usage.ts';

export function costText(cost: Cost): string {
  return cost.estimatedMicros > 0 ? `${usd(cost.micros)} (may be too high)` : usd(cost.micros);
}

export function usd(micros: number | null): string {
  if (micros === null) return 'No data';
  const digits = micros !== 0 && Math.abs(micros) < 10_000 ? 4 : 2;
  const options = { currency: 'USD', maximumFractionDigits: digits, minimumFractionDigits: 2 };
  return (micros / 1e6).toLocaleString(undefined, { ...options, style: 'currency' });
}

export function percent(rate: number | null): string {
  return rate === null ? 'No data' : `${Math.round(rate * 100)}%`;
}

export function tokenText(cost: Cost): string {
  const text = `${cost.inputTokens.toLocaleString()} in, ${cost.outputTokens.toLocaleString()} out`;
  return cost.callsWithoutTokens > 0 ? `${text} (too low)` : text;
}

export function stageName(stage: string | null): string {
  return stage ?? 'Outside a run';
}
