/** Token classification helpers for mutation detection. */
import type { Token } from './places.ts';

/** Keywords that cannot have a value immediately after. */
export const KEYWORDS_AFTER = new Set([
  'return',
  'throw',
  'case',
  'default',
  'typeof',
  'void',
  'delete',
  'in',
  'of',
  'if',
  'while',
  'for',
  'switch',
  'with',
  'catch',
  'finally',
  'new',
]);

/** Check if token ends a value (for determining if + is arithmetic). */
export function isValueEnd(t: Token) {
  if (t.kind === 'word' && !KEYWORDS_AFTER.has(t.text)) return true;
  if (t.kind === 'number') return true;
  if (t.text === ')' || t.text === ']' || t.text === '`' || t.kind === 'template') return true;
  return false;
}

/** Find matching closing paren from opening paren at index start. */
export function findMatchingParen(tokens: Token[], start: number) {
  let depth = 0;
  for (let i = start; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === undefined) continue;
    if (t.text === '(') depth++;
    if (t.text === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
