/** Bounds trace values so saved evidence cannot make a trace response unbounded. */
import type { Fact } from '#contracts/api/trace.ts';

const LIMIT = 50;
const LENGTH = 2_000;

export function fact(label: string, value: string | string[] | undefined): Fact {
  const values = (typeof value === 'string' ? [value] : (value ?? [])).slice(0, LIMIT);
  const cut = values.length === LIMIT || values.some((item) => item.length > LENGTH);
  return { label, values: values.map((item) => item.slice(0, LENGTH)), cut };
}
