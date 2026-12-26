/** Check for + and - arithmetic mutations. */

import { addPlace } from './checks.ts';
import type { Place, Token } from './places.ts';

const KEYWORDS_AFTER = new Set([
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

export function checkPlusMinus(places: Place[], source: string, tokens: Token[], i: number) {
  const t = tokens[i];
  if (!t || (t.text !== '+' && t.text !== '-')) return;
  const prev = tokens[i - 1];
  const next = tokens[i + 1];
  if (!prev || !isValueEnd(prev)) return;
  if (!next || next.kind === 'string' || next.kind === 'template') return;
  if (next.kind === 'sign' && next.text !== '(' && next.text !== '[') return;
  if (prev?.text === '+' || prev?.text === '-' || next?.text === '+' || next?.text === '=') return;
  addPlace(source, places, t, t.text === '+' ? '-' : '+');
}

function isValueEnd(t: Token) {
  if (t.kind === 'word' && !KEYWORDS_AFTER.has(t.text)) return true;
  if (t.kind === 'number') return true;
  if (t.text === ')' || t.text === ']' || t.text === '`' || t.kind === 'template') return true;
  return false;
}
