import type { Facts } from './facts.ts';
import { guard, unguard } from './guard.ts';
import { blankRules } from './rules-blank.ts';
import { fixedRules } from './rules-fixed.ts';
import { paletteRules } from './rules-palette.ts';
import { runRules } from './rules-run.ts';
import { timeRules } from './rules-time.ts';

/** A demo sentence in the design's own files, and what the page says instead. */
export type Rule = [RegExp, string | ((facts: Facts, ...found: string[]) => string)];

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escaped = (text: string) => text.replace(/[&<>"]/g, (one) => ESCAPES[one] ?? one);
/** For words a person wrote: the wording rules leave them alone. */
export const safe = (text: string) => escaped(guard(text));

/**
 * The design's files stay exactly as built, and some of their sentences are demo claims: a price,
 * a proof count, a session time. Every text the page is about to show passes through here.
 */
export function honest(html: string, facts: Facts, route = 'live'): string {
  const rules = [runRules, timeRules, fixedRules, blankRules[route] ?? [], paletteRules].flat();
  const said = rules.reduce((text, [demo, real]) => {
    if (typeof real === 'string') return text.replace(demo, () => real);
    return text.replace(demo, (...found) => real(facts, ...found.map(String)));
  }, html);
  return unguard(said);
}

/** The same for a tile or a chip: every string in it. */
export function honestAll<T>(value: T, facts: Facts, route = 'live'): T {
  if (typeof value === 'string') return honest(value, facts, route) as T;
  if (Array.isArray(value)) return value.map((one) => honestAll(one, facts, route)) as T;
  if (value === null || typeof value !== 'object') return value;
  const entries = Object.entries(value).map(([key, one]) => [key, honestAll(one, facts, route)]);
  return Object.fromEntries(entries) as T;
}
