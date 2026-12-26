// Shows what looks like code but must not be broken: text, comments, patterns and types.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placesIn } from './places.ts';

/** Every broken version of the source, as `before => after`. */
const breaks = (source: string) =>
  placesIn(source).map((place) => `${place.before} => ${place.after}`);

test('text, comments, patterns, types and arrows are left alone', () => {
  const quiet = [
    "export const a = 'b === c && true';",
    '// b === c\n/* b && true */ export const a = 1;',
    'export const a = /[/]===|true&&/;',
    'export const a: Map<string, true> = new Map<string, true>();',
    'export type A = true | false;\nexport interface B { c: true }',
    'export const a = (b: number) => b;',
    'export const a = { true: 1, b: 2 }.true;',
  ];
  for (const source of quiet) assert.deepEqual(breaks(source), [], source);
});

test('code inside template text is broken, the text around it is not', () => {
  const inside = '{b === 1 ? `&&` : 2}';
  const source = `export const a = (b: number) => \`true $${inside} &&\`;`;
  assert.deepEqual(breaks(source), ['=== => !==']);
});

test('each place names its line and its exact position', () => {
  const source = '// é first\nexport const a: boolean =\n  true;\n';
  const [place] = placesIn(source);
  assert.equal(place?.line, 3);
  assert.equal(source.slice(place?.start, place?.end), 'true');
});
