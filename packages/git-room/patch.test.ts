import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { patchId, replay } from './patch.ts';
import { GitRoom } from './room.ts';

/** One room where main moved on after the change was made. */
async function twoEdits(ours: Record<number, string>, theirs: Record<number, string>) {
  const { url, commit: base } = await makeRemote({ 'a.txt': text({}) });
  const room = await GitRoom.open(await tempDir(), url);
  const save = async (content: string) => {
    await room.checkout(base);
    await room.write([{ path: 'a.txt', content }]);
    return room.commit('Edit');
  };
  return { room, base, change: await save(text(ours)), newMain: await save(text(theirs)) };
}

const LINES = Array.from({ length: 20 }, (_, i) => `line ${i}`);
const text = (changes: Record<number, string>) =>
  `${LINES.map((line, i) => changes[i] ?? line).join('\n')}\n`;

test('a change replayed on a newer main keeps its id and both edits', async () => {
  const { room, base, change, newMain } = await twoEdits({ 15: 'ours' }, { 1: 'theirs\nextra' });
  const moved = await replay(room, { base, commit: change }, newMain);
  assert.ok(moved);
  await room.checkout(moved);
  const content = await readFile(path.join(room.files, 'a.txt'), 'utf8');
  assert.match(content, /theirs\nextra[\s\S]*ours/);
  assert.equal(await patchId(room, newMain, moved), await patchId(room, base, change));
});

test('two edits to the same line clash', async () => {
  const { room, base, change, newMain } = await twoEdits({ 5: 'ours' }, { 5: 'theirs' });
  assert.equal(await replay(room, { base, commit: change }, newMain), null);
});

test('a git fault is not reported as a clash', async () => {
  const { room, base, change } = await twoEdits({ 5: 'ours' }, { 6: 'theirs' });
  await assert.rejects(replay(room, { base, commit: change }, 'no-such-commit'));
});

test('one different character gives a different id, in binary files too', async () => {
  const { room, base } = await twoEdits({}, {});
  const ids = new Set<string>();
  for (const content of ['\0one', '\0two']) {
    await room.checkout(base);
    await room.write([{ path: 'b.bin', content }]);
    ids.add(await patchId(room, base, await room.commit('Binary')));
  }
  assert.equal(ids.size, 2);
});

test('a room can take a commit made in another room', async () => {
  const { room, base, change } = await twoEdits({ 3: 'ours' }, {});
  const other = await GitRoom.open(await tempDir(), (await makeRemote({ 'z.txt': 'z' })).url);
  await other.take(room, change);
  assert.equal(await other.treeOf(change), await room.treeOf(change));
  assert.equal((await other.changes(base, change)).length, 1);
});
