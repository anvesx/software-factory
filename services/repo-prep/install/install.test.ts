/** Dependencies are installed once for each lockfile, and copied from there. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { files, settings, start } from '../prep-rig.ts';
import { copyPackages } from './copy-packages.ts';

test('the set-up command copies the prepared packages', async (t) => {
  const { profileFor } = await start(t);
  const { setup } = await profileFor();
  const from = setup.at(-2) ?? '';
  assert.deepEqual(setup, copyPackages(path.dirname(from)));
  assert.equal(await readFile(path.join(from, 'marker.txt'), 'utf8'), 'installed');
});

test('what the install reads is protected, each file once', async (t) => {
  const { profileFor } = await start(t);
  const { protectedPaths } = await profileFor({ ...files, '.npmrc': '' });
  assert.deepEqual(protectedPaths.sort(), [
    '.npmrc',
    'docs',
    'factory.json',
    'package-lock.json',
    'package.json',
  ]);
});

test('two calls at once install once, and so does a later one', async (t) => {
  const { profileFor, ran } = await start(t);
  const [one, two] = await Promise.all([profileFor(), profileFor()]);
  assert.deepEqual(one.setup, two.setup);
  await profileFor();
  assert.equal(ran.length, 1);
});

test('a changed lockfile or install command installs again', async (t) => {
  const { profileFor, ran, cacheDir } = await start(t);
  await profileFor();
  await profileFor({ ...files, 'package-lock.json': '{"lockfileVersion":2}' });
  const other = { ...settings, install: [...settings.install, '--no-audit'] };
  await profileFor({ ...files, 'factory.json': JSON.stringify(other) });
  assert.equal(ran.length, 3);
  assert.equal((await readdir(cacheDir)).length, 3);
});
