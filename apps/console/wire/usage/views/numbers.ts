/** Money, counts and times in words. Money comes in micros: millionths of a US dollar. */
import type { Cost } from '#contracts/ports/accounts/usage.ts';

export const NOT_KNOWN = 'Not known yet';
export const NOT_RECORDED = 'None recorded';
const MICROS_PER_DOLLAR = 1_000_000;
/** Below this, four decimals would show a real cost as nothing. */
const SMALLEST_SHOWN = 100;

/** `about` marks a cost that holds money set aside and never settled. */
export function cost({ micros, estimatedMicros }: Cost): string {
  return estimatedMicros > 0 ? `about ${money(micros)}` : money(micros);
}

export function money(micros: number | null): string {
  if (micros === null) return NOT_KNOWN;
  if (micros > 0 && micros < SMALLEST_SHOWN) return 'under $0.0001';
  const dollars = micros / MICROS_PER_DOLLAR;
  const places = dollars >= 1 ? 2 : 4;
  const digits = { minimumFractionDigits: places, maximumFractionDigits: places };
  return `$${dollars.toLocaleString('en-US', digits)}`;
}

export function tokens(count: number, { callsWithoutTokens }: Cost): string {
  const written = count.toLocaleString('en-US');
  if (callsWithoutTokens === 0) return written;
  return count === 0 ? NOT_KNOWN : `at least ${written}`;
}

export function duration(ms: number | null): string {
  if (ms === null) return NOT_KNOWN;
  if (ms < 1000) return 'under 1 s';
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${seconds % 60} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function moment(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
