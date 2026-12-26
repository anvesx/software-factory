/** Word and sign scanning for the main scanner. */
import { add, type Scan, wordPart } from './scan.ts';

/** Read a word (identifier or keyword). */
export function readWord(s: Scan) {
  const start = s.p - 1;
  while (wordPart(s.src[s.p])) s.p++;
  add(s, 'word', start, s.p);
}

/** Read a sign (punctuation or operator). */
export function readSign(s: Scan) {
  const start = s.p - 1;
  const two = s.src.slice(start, start + 2);
  const three = s.src.slice(start, start + 3);
  if (three === '===' || three === '!==') {
    s.p += 2;
  } else if (SIGNS_TWO.includes(two)) {
    s.p++;
  }
  add(s, 'sign', start, s.p);
}

const SIGNS_TWO = [
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '++',
  '--',
  '+=',
  '-=',
  '=>',
  '<<',
  '>>',
  '&=',
  '|=',
  '^=',
];
