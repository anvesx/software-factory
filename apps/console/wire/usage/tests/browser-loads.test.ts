/** The browser is sent these files as they are, so none may load anything by an alias. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';
import { USAGE_DAYS } from '#contracts/api/usage.ts';
import { PERIODS } from '../state.ts';

const USAGE = new URL('../', import.meta.url);

test('no file of the Usage page needs an alias once its types are gone', async () => {
  const names = await readdir(USAGE, { recursive: true });
  const files = names.filter((name) => name.endsWith('.ts') && !name.startsWith('tests'));
  assert.ok(files.length > 5);
  for (const name of files) {
    const sent = stripTypeScriptTypes(await readFile(new URL(name, USAGE), 'utf8'));
    assert.doesNotMatch(sent, /^(import|export)[^;]*?from '#/m, name);
  }
});

test('the periods are the ones the server reads', () => {
  assert.deepEqual(PERIODS, USAGE_DAYS);
});
