/** String and number scanning for the main scanner. */
import { add, digit, type Scan } from './scan.ts';

/** Read a string literal. */
export function readString(s: Scan, q: string) {
  const start = s.p - 1;
  while (s.p < s.src.length) {
    const c = s.src[s.p];
    if (c === '\\') {
      s.p += 2;
      continue;
    }
    if (c === q) {
      s.p++;
      add(s, 'string', start, s.p);
      return;
    }
    s.p++;
  }
  add(s, 'string', start, s.p);
}

/** Read a number literal. */
export function readNumber(s: Scan) {
  const start = s.p - 1;
  if (s.src[s.p - 1] === '0' && (s.src[s.p] === 'x' || s.src[s.p] === 'X')) {
    s.p += 2;
    while (hex(s.src[s.p])) s.p++;
    if (s.src[s.p] === 'n') s.p++;
    add(s, 'number', start, s.p);
    return;
  }
  while (digit(s.src[s.p])) s.p++;
  if (s.src[s.p] === '.' && digit(s.src[s.p + 1])) {
    s.p++;
    while (digit(s.src[s.p])) s.p++;
  }
  if (s.src[s.p] === 'e' || s.src[s.p] === 'E') {
    s.p++;
    if (s.src[s.p] === '+' || s.src[s.p] === '-') s.p++;
    while (digit(s.src[s.p])) s.p++;
  }
  if (s.src[s.p] === 'n') s.p++;
  add(s, 'number', start, s.p);
}

function hex(c: string | undefined) {
  return digit(c) || (c && ((c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')));
}
