/** Each unusable file is refused by its own name, so its owner knows what to repair. */
import assert from 'node:assert/strict';
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { files, start } from '../prep-rig.ts';
import { RepoNotReady } from '../repo-prep.ts';

const { 'factory.json': _, ...withoutSettings } = files;
const cases: [string, Record<string, string>, string][] = [
  ['no factory.json', withoutSettings, 'factory.json is missing'],
  ['factory.json is not JSON', { ...files, 'factory.json': '{' }, 'factory.json is not valid JSON'],
  ['package.json is not JSON', { ...files, 'package.json': '{' }, 'package.json is not valid JSON'],
  ['package.json is null', { ...files, 'package.json': 'null' }, 'package.json is not an object'],
  ['package.json is a list', { ...files, 'package.json': '[]' }, 'package.json is not an object'],
];

for (const [name, repo, message] of cases) {
  test(name, async (t) => {
    const { profileFor, ran } = await start(t);
    await assert.rejects(profileFor(repo), new RepoNotReady(message));
    assert.equal(ran.length, 0);
  });
}

test('the end of a failed install is set apart from the sentence before it', async (t) => {
  const { profileFor } = await start(t, async () => ({
    exitCode: 1,
    output: 'npm ERR! 404',
    timedOut: false,
  }));
  await assert.rejects(profileFor(), new RepoNotReady('Install failed: npm ERR! 404'));
});

test('an install without packages is refused, unless the repo needs none', async (t) => {
  const { profileFor } = await start(t, async (cwd) => {
    await rm(path.join(cwd, 'node_modules'), { recursive: true });
    return { exitCode: 0, output: '', timedOut: false };
  });
  const needsOne = { ...files, 'package.json': '{"dependencies":{"zod":"4.6.7"}}' };
  await assert.rejects(profileFor(needsOne), /ended without a node_modules folder/);
  const { setup } = await profileFor();
  assert.deepEqual(await readdir(setup.at(-2) ?? ''), []);
});
