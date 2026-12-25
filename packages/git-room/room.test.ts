import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { GitRoom } from './room.ts';

async function openRoom() {
  const remote = await makeRemote({ 'a.txt': 'one\n', 'src/b.txt': 'two\n' });
  const room = await GitRoom.open(await tempDir(), remote.url);
  await room.checkout(remote.commit);
  return { room, remote };
}

test('a change is committed and listed with its status and mode', async () => {
  const { room, remote } = await openRoom();
  await room.write([{ path: 'src/new.txt', content: 'three\n' }]);
  const commit = await room.commit('Add a file');
  assert.deepEqual(await room.changes(remote.commit, commit), [
    { status: 'A', mode: '100644', path: 'src/new.txt' },
  ]);
  assert.match(await room.diff(remote.commit, commit), /\+three/);
});

test('checkout removes every trace of the last attempt', async () => {
  const { room, remote } = await openRoom();
  await writeFile(path.join(room.files, 'a.txt'), 'changed');
  await writeFile(path.join(room.files, 'left-over.txt'), 'x');
  await room.checkout(remote.commit);
  assert.equal(await readFile(path.join(room.files, 'a.txt'), 'utf8'), 'one\n');
  assert.equal(existsSync(path.join(room.files, 'left-over.txt')), false);
});

test('the same files give the same tree in two rooms', async () => {
  const { room, remote } = await openRoom();
  const other = await GitRoom.open(await tempDir(), remote.url);
  await other.checkout(remote.commit);
  for (const each of [room, other]) await each.write([{ path: 'c.txt', content: 'c' }]);
  const [first, second] = [await room.commit('One'), await other.commit('Two')];
  assert.equal(await room.treeOf(first), await other.treeOf(second));
});

test('a file cannot be written outside the room, not even through a link', async () => {
  const { room } = await openRoom();
  await symlink(await tempDir(), path.join(room.files, 'link'));
  for (const target of ['../escape.txt', '/tmp/escape.txt', 'link/escape.txt']) {
    await assert.rejects(room.write([{ path: target, content: 'x' }]), /outside the room/);
  }
});

test('a git error never shows the login inside a remote address', async () => {
  const room = await GitRoom.open(await tempDir(), (await makeRemote({ a: '1' })).url);
  const pushed = room.git('push', 'file://user:secret-token@/nowhere', 'HEAD:refs/heads/x');
  await assert.rejects(pushed, (error: Error & { stderr: string }) => {
    assert.match(error.message, /nowhere/);
    assert.doesNotMatch(error.message + error.stderr, /secret-token/);
    return true;
  });
});
