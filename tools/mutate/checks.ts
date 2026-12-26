/** Individual mutation checks, each returning a place or undefined. */
import type { Place, Token } from './places.ts';

/** Add a place to the list. */
export function addPlace(source: string, places: Place[], t: Token, after: string) {
  const line = source.slice(0, t.start).split('\n').length;
  places.push({ start: t.start, end: t.end, line, before: t.text, after });
}

/** Check for comparison operator mutations. */
export function checkComparison(places: Place[], source: string, tokens: Token[], i: number) {
  const t = tokens[i];
  if (!t) return;
  const next = tokens[i + 1];
  if (t.text === '===' && next?.text !== '=') addPlace(source, places, t, '!==');
  if (t.text === '!==' && next?.text !== '=') addPlace(source, places, t, '===');
  if (t.text === '<') addPlace(source, places, t, '<=');
  if (t.text === '<=' && t.start > 0 && source[t.start - 1] !== '<')
    addPlace(source, places, t, '<');
  if (t.text === '>') addPlace(source, places, t, '>=');
  if (
    t.text === '>=' &&
    t.start > 0 &&
    source[t.start - 1] !== '>' &&
    source[t.start - 1] !== '='
  ) {
    addPlace(source, places, t, '>');
  }
  if (t.text === '&&') addPlace(source, places, t, '||');
  if (t.text === '||') addPlace(source, places, t, '&&');
}

/** Check for true/false mutations. */
export function checkTrueFalse(places: Place[], source: string, tokens: Token[], i: number) {
  const t = tokens[i];
  if (!t) return;
  const prev = tokens[i - 1];
  const next = tokens[i + 1];
  if (t.text === 'true' && !isProperty(prev, next)) addPlace(source, places, t, 'false');
  if (t.text === 'false' && !isProperty(prev, next)) addPlace(source, places, t, 'true');
}

function isProperty(prev: Token | undefined, next: Token | undefined) {
  if (prev?.text === '.') return true;
  if (next?.text === ':' && (prev?.text === '{' || prev?.text === ',')) return true;
  return false;
}

/** Check for throw mutation. */
export function checkThrow(places: Place[], source: string, t: Token) {
  if (t.text === 'throw') addPlace(source, places, t, 'void');
}
