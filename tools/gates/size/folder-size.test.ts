import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkFolderSize } from './folder-size.ts';

const files = (folder: string, count: number) =>
  Array.from({ length: count }, (_, n) => ({ path: `${folder}/${n}.ts`, text: '' }));

test('a folder of 10 files passes and one of 11 is refused by name', () => {
  assert.deepEqual(checkFolderSize(files('a', 10)).problems, []);
  assert.deepEqual(checkFolderSize(files('a', 11)).problems, ['a holds 11 files, the limit is 10']);
});

test('files in a folder below are not counted for the folder above', () => {
  const report = checkFolderSize([...files('a', 9), ...files('a/b', 9)]);
  assert.deepEqual(report, { name: 'folder size', checked: 2, problems: [] });
});
