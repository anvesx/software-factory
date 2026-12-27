/** What one wording rule looks like, and the pieces rules are written with. */
import type { Facts } from '../runs/facts.ts';
import { guard } from '../sign-in/guard.ts';

/** A demo sentence in the design's own files, and what the page says instead. */
export type Rule = [RegExp, string | ((facts: Facts, ...found: string[]) => string)];

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

/** For words a person wrote: the wording rules leave them alone. */
export function safe(text: string): string {
  return escaped(guard(text));
}

export function escaped(text: string): string {
  return text.replace(/[&<>"]/g, (one) => ESCAPES[one] ?? one);
}
