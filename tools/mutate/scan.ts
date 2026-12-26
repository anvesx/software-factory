/** Turns JavaScript (or TypeScript with types erased) into tokens with positions.
 * Skips comments, goes into ${...} of templates (also nested). */

import { readNumber, readString } from './atoms.ts';
import { isPatternStart, readPattern } from './pattern.ts';
import type { Token } from './places.ts';
import { readSign, readWord } from './sign.ts';
import { readTemplate } from './template.ts';

export function scanTokens(source: string): Token[] {
  const s = new Scan(source);
  while (s.p < source.length) s.step();
  return s.out;
}

export type Kind = 'word' | 'number' | 'string' | 'pattern' | 'template' | 'sign';

export class Scan {
  src: string;
  p = 0;
  out: Token[] = [];
  constructor(src: string) {
    this.src = src;
  }
  step() {
    const c = this.src[this.p++];
    if (c === undefined) return;
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') return;
    if (c === '/' && this.src[this.p] === '/') return this.lineComment();
    if (c === '/' && this.src[this.p] === '*') return this.blockComment();
    if (c === '/' && isPatternStart(this.out)) return readPattern(this);
    if (c === '`') return readTemplate(this);
    if (c === "'" || c === '"') return readString(this, c);
    if (digit(c) || (c === '.' && digit(this.src[this.p]))) return readNumber(this);
    if (wordStart(c)) return readWord(this);
    readSign(this);
  }
  lineComment() {
    this.p++;
    while (this.p < this.src.length && this.src[this.p] !== '\n') this.p++;
  }
  blockComment() {
    this.p++;
    while (this.p < this.src.length - 1) {
      if (this.src[this.p] === '*' && this.src[this.p + 1] === '/') {
        this.p += 2;
        return;
      }
      this.p++;
    }
    this.p = this.src.length;
  }
}

export function add(s: Scan, kind: Kind, start: number, end: number) {
  s.out.push({ kind, start, end, text: s.src.slice(start, end) });
}

export function digit(c: string | undefined) {
  return c && c >= '0' && c <= '9';
}

export function wordStart(c: string) {
  return c === '_' || c === '$' || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

export function wordPart(c: string | undefined) {
  return c && (wordStart(c) || (c >= '0' && c <= '9'));
}
