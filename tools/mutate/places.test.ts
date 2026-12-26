// Shows which small breaks the tool finds in a file, and what it must leave alone.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placesIn } from './places.ts';

/** Every broken version of the source, as `before => after`. */
const breaks = (source: string) =>
  placesIn(source).map((place) => `${place.before} => ${place.after}`);

/** The source with one place broken. */
const broken = (source: string, index: number) => {
  const place = placesIn(source)[index];
  assert.ok(place);
  return source.slice(0, place.start) + place.after + source.slice(place.end);
};

test('each comparison and each and/or is swapped for its neighbour', () => {
  assert.deepEqual(breaks('export const a = (b: number, c: number) => b === c;'), ['=== => !==']);
  assert.deepEqual(breaks('export const a = (b: number, c: number) => b !== c;'), ['!== => ===']);
  assert.deepEqual(breaks('export const a = (b: number, c: number) => b < c;'), ['< => <=']);
  assert.deepEqual(breaks('export const a = (b: number, c: number) => b <= c;'), ['<= => <']);
  assert.deepEqual(breaks('export const a = (b: number, c: number) => b > c;'), ['> => >=']);
  assert.deepEqual(breaks('export const a = (b: number, c: number) => b >= c;'), ['>= => >']);
  assert.deepEqual(breaks('export const a = (b: boolean, c: boolean) => b && c;'), ['&& => ||']);
  assert.deepEqual(breaks('export const a = (b: boolean, c: boolean) => b || c;'), ['|| => &&']);
});

test('true, false, plus and minus are swapped', () => {
  assert.deepEqual(breaks('export const a = true;'), ['true => false']);
  assert.deepEqual(breaks('export const a = false;'), ['false => true']);
  assert.deepEqual(breaks('export const a = (b: number) => b + 1;'), ['+ => -']);
  assert.deepEqual(breaks('export const a = (b: number) => b - 1;'), ['- => +']);
});

test('joining text, counting up and a minus sign are not number sums', () => {
  assert.deepEqual(breaks("export const a = (b: string) => 'x' + b;"), []);
  assert.deepEqual(breaks("export const a = (b: string) => b + 'x';"), []);
  assert.deepEqual(breaks('export const a = (b: string) => b + `x`;'), []);
  assert.deepEqual(breaks('let a = -1;\na++;\na--;\na += 2;\na -= 2;'), []);
});

test('a throw no longer throws', () => {
  const source = "export function a() {\n  throw new Error('no');\n}\n";
  assert.equal(placesIn(source).length, 1);
  assert.equal(placesIn(source)[0]?.line, 2);
  const run = broken(source, 0).replace('export ', '');
  assert.equal(new Function(`${run}; a(); return 'went on';`)(), 'went on');
});

test('an awaited call standing alone is left out, one whose answer is used is not', () => {
  const alone = 'export async function a(b: () => Promise<void>) {\n  await b();\n}\n';
  assert.equal(placesIn(alone).length, 1);
  assert.doesNotMatch(broken(alone, 0), /await b\(\)/);
  const used = 'export async function a(b: () => Promise<number>) {\n  return await b();\n}\n';
  assert.deepEqual(breaks(used), []);
});

test('an if is never entered, whatever brackets its condition holds', () => {
  const source =
    "export function a(b: (x: string) => string) {\n  if (b(')')) return 1;\n  return 2;\n}\n";
  assert.equal(placesIn(source).length, 1);
  assert.match(broken(source, 0), /if \(false\) return 1;/);
});
