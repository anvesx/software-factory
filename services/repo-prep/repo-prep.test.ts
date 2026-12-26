/** What the factory learns about a connected repo from the files on its main branch. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { files, selfRepo, settings, start } from './prep-rig.ts';
import { RepoNotReady } from './repo-prep.ts';

const refused =
  (...words: string[]) =>
  (error: unknown) => {
    assert.ok(error instanceof RepoNotReady, String(error));
    for (const word of words) assert.ok(error.message.includes(word), error.message);
    return true;
  };
const changed = (change: object) => ({
  ...files,
  'factory.json': JSON.stringify({ ...settings, ...change }),
});
const without = (name: string) =>
  Object.fromEntries(Object.entries(files).filter(([file]) => file !== name));

test('the repo gives its commands, and the factory adds the name, address and set-up', async (t) => {
  const { profileFor, ran } = await start(t);
  const { setup, protectedPaths, ...profile } = await profileFor();
  const { install, protectedPaths: _, ...commands } = settings;
  assert.deepEqual(profile, {
    ...commands,
    name: 'shop',
    remoteUrl: 'https://github.com/ana/shop.git',
  });
  assert.equal(setup[0], 'cp');
  assert.deepEqual(ran[0]?.args.slice(1), install);
});

test("the factory's own repo keeps its built-in profile with the new address", async (t) => {
  const { profileFor, ran } = await start(t);
  const own = { 'package.json': '{"name":"factory"}', 'tools/gate.ts': '// gate' };
  const address = { remoteUrl: 'https://github.com/ana/shop.git' };
  assert.deepEqual(await profileFor(own), { ...selfRepo, ...address });
  assert.equal(ran.length, 0);
});

test('a repo that only looks a little like the factory needs its own settings', async (t) => {
  const { profileFor } = await start(t);
  await assert.rejects(profileFor({ 'package.json': '{"name":"factory"}' }), RepoNotReady);
  const other = { 'package.json': '{"name":"shop"}', 'tools/gate.ts': '' };
  await assert.rejects(profileFor(other), refused('factory.json'));
});

test('a missing file is named', async (t) => {
  const { profileFor, ran } = await start(t);
  await assert.rejects(profileFor(without('factory.json')), refused('factory.json'));
  await assert.rejects(profileFor(without('package.json')), refused('package.json'));
  await assert.rejects(profileFor(without('package-lock.json')), refused('lockfile'));
  assert.equal(ran.length, 0);
});

test('a wrong field is named, and nothing runs', async (t) => {
  const { profileFor, ran } = await start(t);
  const wrong: [object, string][] = [
    [{ typeCheck: undefined }, 'typeCheck'],
    [{ typeCheck: 'tsc' }, 'typeCheck'],
    [{ fullCheck: [] }, 'fullCheck'],
    [{ passedLine: 'ok' }, 'passedLine'],
    [{ traps: { pass: settings.traps.pass } }, 'traps.fail'],
    [{ setup: ['cp'] }, 'setup'],
    [{ install: ['npm', 'ci'] }, '--ignore-scripts'],
  ];
  for (const [change, field] of wrong) {
    await assert.rejects(profileFor(changed(change)), refused('factory.json', field));
  }
  assert.equal(ran.length, 0);
});

test('a file that is not JSON is named', async (t) => {
  const { profileFor } = await start(t);
  for (const name of ['factory.json', 'package.json']) {
    await assert.rejects(profileFor({ ...files, [name]: '{ oops' }), refused(name));
  }
});
