import type { Facts } from '../runs/facts.ts';
import { guard } from '../sign-in/guard.ts';

/** A demo sentence in the design's own files, and what the page says instead. */
export type Rule = [RegExp, string | ((facts: Facts, ...found: string[]) => string)];

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escaped = (text: string) => text.replace(/[&<>"]/g, (one) => ESCAPES[one] ?? one);
/** For words a person wrote: the wording rules leave them alone. */
export const safe = (text: string) => escaped(guard(text));
