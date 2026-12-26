/** Pattern (regex) scanning for the main scanner. */

import type { Token } from './places.ts';
import { add, type Scan, wordPart } from './scan.ts';

/** Check if a slash starts a pattern (not division). */
export function isPatternStart(out: Token[]) {
  const last = out.at(-1);
  if (!last) return true;
  if (last.kind === 'sign' && ![')', ']', '}'].includes(last.text)) return true;
  if (last.kind === 'word' && PATTERN_KW.has(last.text)) return true;
  return false;
}

const PATTERN_KW = new Set([
  'return',
  'throw',
  'case',
  'default',
  'typeof',
  'void',
  'delete',
  'in',
  'of',
]);

/** Read a regex pattern. */
export function readPattern(s: Scan) {
  const start = s.p - 1;
  while (s.p < s.src.length) {
    const c = s.src[s.p];
    s.p++;
    if (c === undefined) continue;
    if (c === '\\') {
      s.p++;
      continue;
    }
    if (c === '[') {
      while (s.p < s.src.length && s.src[s.p] !== ']') {
        if (s.src[s.p] === '\\') s.p++;
        s.p++;
      }
      s.p++;
      continue;
    }
    if (c === '/') {
      while (s.p < s.src.length && wordPart(s.src[s.p])) s.p++;
      add(s, 'pattern', start, s.p);
      return;
    }
  }
  s.p = start + 1;
  add(s, 'sign', start, s.p);
}
