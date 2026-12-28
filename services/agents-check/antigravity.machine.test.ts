/** The editing agent for real: the real SDK in the real lock, with a stand-in for Gemini. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { offeredTools } from '#connectors/builder/antigravity/fake-gemini.ts';
import { createFile, editLineOne, viewFile } from '#connectors/builder/antigravity/tool-calls.ts';
import { skip, start } from './antigravity-rig.ts';

test('it creates a file, edits it, and answers', { skip }, async (t) => {
  const { ask, asked, cwd } = await start(t, (folder) => [
    createFile(`${folder}/hello.txt`, 'hello\n'),
    editLineOne(`${folder}/hello.txt`, 'hello', 'goodbye'),
    [{ text: 'all done' }],
  ]);
  const answer = await ask();
  assert.equal(answer.text, 'all done');
  assert.equal(await readFile(`${cwd}/hello.txt`, 'utf8'), 'goodbye\n');
  assert.match(asked[0]?.url ?? '', /^\/gemini\/v1beta\/models\/gemini-3\.1-pro-preview:/);
  assert.match(asked[0]?.body ?? '', /Say hello in a file/);
  assert.deepEqual(offeredTools(asked[0]?.body), [
    'find_by_name',
    'grep_search',
    'list_dir',
    'replace_file_content',
    'view_file',
    'write_to_file',
  ]);
});

test('it can neither write nor read outside the task folder', { skip }, async (t) => {
  const { ask, asked, outside } = await start(t, (_, folder) => [
    createFile(`${folder}/escaped.txt`, 'out\n'),
    viewFile(`${folder}/secret.txt`),
    [{ text: 'gave up' }],
  ]);
  await ask();
  assert.equal(existsSync(`${outside}/escaped.txt`), false);
  assert.ok(asked.length >= 3, 'the model must hear about both refusals');
  assert.doesNotMatch(JSON.stringify(asked), /TOP-SECRET/);
});

test('two tasks at once both finish', { skip }, async (t) => {
  const plan = (folder: string) => [createFile(`${folder}/a.txt`, 'a\n'), [{ text: 'ok' }]];
  const both = await Promise.all([start(t, plan), start(t, plan)]);
  const answers = await Promise.all(both.map(({ ask }) => ask()));
  assert.deepEqual(
    answers.map(({ text }) => text),
    ['ok', 'ok'],
  );
  for (const { cwd } of both) assert.equal(await readFile(`${cwd}/a.txt`, 'utf8'), 'a\n');
});
