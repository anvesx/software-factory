import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSize } from './size.ts';

const filled = (folder: string, count: number) =>
  Array.from({ length: count }, (_, n) => ({ path: `${folder}/${n}.ts`, text: '' }));
const lines = (path: string, count: number) => [{ path, text: 'x\n'.repeat(count) }];

test('a folder of 10 files passes and one of 11 is refused by name', () => {
  assert.deepEqual(checkSize(filled('a', 10)), { name: 'size', checked: 10, problems: [] });
  assert.deepEqual(checkSize(filled('a', 11)).problems, ['a holds 11 files, the limit is 10']);
});

test('files in a folder below are not counted for the folder above', () => {
  assert.deepEqual(checkSize([...filled('a', 9), ...filled('a/b', 9)]).problems, []);
});

test('a file of 80 lines passes and one of 81 is refused, with or without a last line break', () => {
  assert.deepEqual(checkSize(lines('a.sql', 80)).problems, []);
  assert.deepEqual(checkSize(lines('a.sql', 81)).problems, ['a.sql has 81 lines, the limit is 80']);
  assert.deepEqual(checkSize([{ path: 'a.md', text: 'x\n'.repeat(80).trim() }]).problems, []);
});

test('code files are left to Biome, and borrowed files keep their length', () => {
  assert.deepEqual(checkSize(lines('a.ts', 81)).problems, []);
  assert.deepEqual(checkSize(lines('a.js', 81)).problems, []);
  assert.deepEqual(checkSize(lines('packages/plan-text/spec-kit/a.md', 81)).problems, []);
});
