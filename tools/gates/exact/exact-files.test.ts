import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkFileSize } from '../size/file-size.ts';

const path = 'apps/console/app.js';
const text = readFileSync(path, 'utf8');

test('a screen served exactly as designed may be longer than 80 lines', () => {
  assert.ok(text.split('\n').length > 500);
  assert.deepEqual(checkFileSize([{ path, text }]).problems, []);
});

test('one changed letter, or the same text under another name, is refused again', () => {
  const edited = text.replace('Logic', 'logic');
  assert.notEqual(edited, text);
  assert.equal(checkFileSize([{ path, text: edited }]).problems.length, 1);
  assert.equal(checkFileSize([{ path: 'apps/console/other.js', text }]).problems.length, 1);
});
