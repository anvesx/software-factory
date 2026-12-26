/** Finds places to mutate in JavaScript/TypeScript source.
 * Uses stripTypeScriptTypes to preserve positions while removing types. */
import { stripTypeScriptTypes } from 'node:module';
import { findAwaitEnd, isStatementStart } from './await-check.ts';
import { checkComparison, checkThrow, checkTrueFalse } from './checks.ts';
import { checkPlusMinus } from './plus-minus.ts';
import { type Kind, scanTokens } from './scan.ts';
import { findMatchingParen } from './token-helpers.ts';

/** A place that can be mutated. start/end are positions in the original source. */
export interface Place {
  start: number;
  end: number;
  line: number;
  before: string;
  after: string;
}

export interface Token {
  kind: Kind;
  start: number;
  end: number;
  text: string;
}

/** Find all mutation places in source, sorted by start position. */
export function placesIn(source: string): Place[] {
  const stripped = stripTypeScriptTypes(source);
  const tokens = scanTokens(stripped);
  const places: Place[] = [];
  for (let i = 0; i < tokens.length; i++) {
    checkComparison(places, source, tokens, i);
    checkTrueFalse(places, source, tokens, i);
    checkPlusMinus(places, source, tokens, i);
    const t = tokens[i];
    if (t) checkThrow(places, source, t);
    checkIf(places, source, tokens, i);
    checkAwait(places, source, tokens, i);
  }
  return places.sort((a, b) => a.start - b.start);
}

function checkIf(places: Place[], source: string, tokens: Token[], i: number) {
  const t = tokens[i];
  if (!t) return;
  const next = tokens[i + 1];
  if (t.text !== 'if' || !next || next.text !== '(') return;
  const end = findMatchingParen(tokens, i + 1);
  if (end < 0) return;
  const condStart = next.end;
  const condEnd = tokens[end]?.start;
  if (condEnd === undefined) return;
  const line = source.slice(0, condStart).split('\n').length;
  places.push({
    start: condStart,
    end: condEnd,
    line,
    before: source.slice(condStart, condEnd),
    after: 'false',
  });
}

function checkAwait(places: Place[], source: string, tokens: Token[], i: number) {
  const t = tokens[i];
  if (t?.text !== 'await') return;
  const next = tokens[i + 1];
  if (next?.kind !== 'word') return;
  const callEnd = findAwaitEnd(tokens, i);
  if (callEnd < 0) return;
  const semicolon = tokens[callEnd];
  if (semicolon?.text !== ';') return;
  const prev = tokens[i - 1];
  if (prev && !isStatementStart(prev)) return;
  const start = t.start;
  const end = semicolon.end;
  const line = source.slice(0, start).split('\n').length;
  places.push({ start, end, line, before: source.slice(start, end), after: 'void 0;' });
}
