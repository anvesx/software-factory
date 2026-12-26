/** Checks for standalone await statements. */
import type { Token } from './places.ts';

/** Find the end of an await statement, or -1 if not standalone. */
export function findAwaitEnd(tokens: Token[], start: number) {
  let depth = 0;
  for (let i = start + 1; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === undefined) continue;
    if (t.text === '(' || t.text === '[' || t.text === '{') depth++;
    if (t.text === ')' || t.text === ']' || t.text === '}') depth--;
    if (t.text === ';' && depth === 0) return i;
    if (depth === 0 && t.text === '}') return -1;
  }
  return -1;
}

export function isStatementStart(t: Token | undefined) {
  if (!t) return true;
  return t.text === ';' || t.text === '{' || t.text === '}' || t.text === ')';
}
