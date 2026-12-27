/** Passes every text the page is about to show through the wording rules. */
import { blankRules } from '../rules/rules-blank.ts';
import { fixedRules } from '../rules/rules-fixed.ts';
import { paletteRules } from '../rules/rules-palette.ts';
import { runRules } from '../rules/rules-run.ts';
import { timeRules } from '../rules/rules-time.ts';
import type { Facts } from '../runs/facts.ts';
import { unguard } from '../sign-in/guard.ts';

/** The same for a tile or a chip: every string in it. */
export function honestAll<T>(value: T, facts: Facts, route = 'live'): T {
  if (typeof value === 'string') return honest(value, facts, route) as T;
  if (Array.isArray(value)) return value.map((one) => honestAll(one, facts, route)) as T;
  if (value === null || typeof value !== 'object') return value;
  const entries = Object.entries(value).map(([key, one]) => [key, honestAll(one, facts, route)]);
  return Object.fromEntries(entries) as T;
}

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
