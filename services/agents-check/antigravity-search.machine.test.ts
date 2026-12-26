/** What the editing agent can find: its own task folder, and nothing beside it. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { findByName, listFolder, search } from '#connectors/builder/antigravity/fake-gemini.ts';
import { skip, start } from './antigravity-rig.ts';

test('it can search the task folder', { skip }, async (t) => {
  const { ask, asked, cwd } = await start(t, (folder) => [
    search(folder, 'needle'),
    [{ text: 'found' }],
  ]);
  await writeFile(`${cwd}/hay.txt`, 'straw\nneedle here\n');
  await ask();
  assert.match(asked.at(-1)?.body ?? '', /needle here/);
});

test('searching and listing outside the task folder shows nothing', { skip }, async (t) => {
  const { ask, asked } = await start(t, (_, folder) => [
    search(folder, 'TOP-'),
    listFolder(folder),
    findByName(folder, '*.txt'),
    [{ text: 'gave up' }],
  ]);
  await ask();
  const refusals = asked.at(-1)?.body.match(/denied by pre-tool hook/g) ?? [];
  assert.equal(refusals.length, 3);
  assert.doesNotMatch(JSON.stringify(asked), /TOP-SECRET|secret\.txt/);
});
