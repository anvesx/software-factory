import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import { BASE_REF, freshRunRoom, openRunRoom, setUpRoom, startBuild } from './run-rooms.ts';

async function place() {
  const { url, commit } = await makeRemote({ 'a.txt': 'one' });
  return {
    commit,
    at: { workDir: await tempDir(), runId: 'r1', name: 'build', remoteUrl: url } as const,
  };
}

test('an opened room keeps earlier work and a fresh room does not', async () => {
  const { at } = await place();
  const room = await openRunRoom(at);
  await writeFile(path.join(room.files, 'left.txt'), 'x');
  assert.ok(existsSync(path.join((await openRunRoom(at)).files, 'left.txt')));
  assert.ok(!existsSync(path.join((await freshRunRoom(at)).files, 'left.txt')));
});

test('a build starts from the base plus the approved tests', async () => {
  const { at, commit } = await place();
  const room = await openRunRoom(at);
  const start = await startBuild(room, commit, [{ path: 'a.test.mjs', content: 'check' }]);
  assert.equal(await room.commitOf(BASE_REF), commit);
  assert.deepEqual(
    (await room.changes(commit, start)).map((change) => change.path),
    ['a.test.mjs'],
  );
  assert.equal(await readFile(path.join(room.files, 'a.txt'), 'utf8'), 'one');
});

test('a failed setup stops the step', async () => {
  const { at } = await place();
  const room = await openRunRoom(at);
  await assert.rejects(
    setUpRoom(openSandbox(), sampleRepo({ setup: ['false'] }), room),
    /Setup of demo/,
  );
});
