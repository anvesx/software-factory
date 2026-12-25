import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkAnswer } from './answer.ts';

const inCommit = new Set(['docs/a.md', ...Array.from({ length: 13 }, (_, i) => `src/${i}.ts`)]);
const check = checkAnswer(inCommit, ['src']);
const answer = (files: string[], extra = {}) => ({ cause: 'c', files, ...extra });

test('an answer names 1 to 12 files, each counted once', async () => {
  const many = Array.from({ length: 13 }, (_, i) => `src/${i}.ts`);
  assert.throws(() => check(answer([])), /1 to 12/);
  assert.throws(() => check(answer(many)), /1 to 12/);
  assert.equal((await check(answer(many.slice(1)))).files.length, 12);
  assert.deepEqual((await check(answer(['src/0.ts', 'src/0.ts']))).files, ['src/0.ts']);
});

test('files all outside the ticket paths need newFile', async () => {
  assert.throws(() => check(answer(['docs/a.md'])), /newFile/);
  assert.deepEqual(await check(answer(['docs/a.md'], { newFile: true })), {
    cause: 'c',
    files: ['docs/a.md'],
  });
});
