/** One install: a folder and a home of its own, and nothing left behind when it fails. */
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { files, start } from '../prep-rig.ts';
import { RepoNotReady } from '../repo-prep.ts';

const HOME = '.install-home';

test('the install sees only the files it needs and may write only its own folder', async (t) => {
  const repo = { ...files, '.npmrc': 'fund=false', 'README.md': 'hello' };
  let seen: string[] = [];
  const { profileFor, ran, cacheDir } = await start(t, async (cwd) => {
    seen = await readdir(cwd);
    return { exitCode: 0, output: '', timedOut: false };
  });
  await profileFor(repo);
  assert.deepEqual(seen.sort(), [
    HOME,
    '.npmrc',
    'node_modules',
    'package-lock.json',
    'package.json',
  ]);
  assert.equal(ran[0]?.network, 'model-door');
  assert.deepEqual(ran[0]?.writable, [ran[0]?.cwd]);
  assert.equal(path.dirname(ran[0]?.cwd ?? ''), cacheDir);
});

test('the install has a home of its own, which is not kept with the packages', async (t) => {
  let homeWasThere = false;
  const { profileFor, ran } = await start(t, async (cwd) => {
    homeWasThere = (await readdir(cwd)).includes(HOME);
    return { exitCode: 0, output: '', timedOut: false };
  });
  const { setup } = await profileFor();
  const { command, args, cwd = '' } = ran[0] ?? {};
  assert.deepEqual([command, args?.[0]], ['/usr/bin/env', `HOME=${path.join(cwd, HOME)}`]);
  assert.ok(homeWasThere);
  assert.ok(!(await readdir(path.dirname(setup.at(-2) ?? ''))).includes(HOME));
});

test('a failed or slow install is refused, leaves nothing, and is tried again', async (t) => {
  const answers = [
    { exitCode: 1, output: `${'x'.repeat(5000)} E404 no such package`, timedOut: false },
    { exitCode: null, output: '', timedOut: true },
    { exitCode: 0, output: '', timedOut: false },
  ];
  const { profileFor, ran, cacheDir } = await start(t, async () => {
    return answers.shift() ?? assert.fail('one install too many');
  });
  await assert.rejects(profileFor(), (error: Error) => {
    assert.ok(error instanceof RepoNotReady);
    assert.match(error.message, /E404 no such package/);
    return error.message.length < 1500;
  });
  await assert.rejects(profileFor(), RepoNotReady);
  assert.deepEqual(await readdir(cacheDir), []);
  await profileFor();
  assert.equal(ran.length, 3);
});
