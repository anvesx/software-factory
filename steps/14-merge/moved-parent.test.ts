import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { patchId } from '#packages/git-room/patch.ts';
import { BASE_REF } from '#packages/run-rooms/run-rooms.ts';
import { mergeStep } from './merge.ts';
import { LINES, world } from './test-world.ts';

const verifying = { kind: 'failed', sendBackTo: 'verifying' };

test('when the parent branch moved without a clash nothing merges and the same change is patched anew', async () => {
  const w = await world();
  const parent = await w.moveParent(LINES.replace('nine', 'NINE'));
  assert.partialDeepStrictEqual(await mergeStep(w.deps)(w.context), verifying);
  assert.equal(await w.deps.codeHost.parentCommit(), parent);
  const next = await w.evidence.latest('patch');
  assert.ok(next && next.commit !== w.patch.commit);
  assert.equal(next.base, parent);
  assert.equal(next.patchId, w.patch.patchId);
  assert.equal(await patchId(w.room, parent, next.commit), w.patch.patchId);
  assert.equal(next.tree, await w.room.treeOf(next.commit));
  assert.equal(await w.room.commitOf(BASE_REF), parent);
  assert.equal(await w.room.commitOf('HEAD'), next.commit);
  assert.deepEqual(w.closed, []);
});

test('when the parent branch moved with a clash the run goes back to building with feedback', async () => {
  const w = await world();
  const parent = await w.moveParent(LINES.replace('one', 'uno'));
  const result = await mergeStep(w.deps)(w.context);
  assert.partialDeepStrictEqual(result, { kind: 'failed', sendBackTo: 'building' });
  assert.equal((await w.evidence.latest('feedback'))?.from, 'merge');
  assert.equal(await w.deps.codeHost.parentCommit(), parent);
  assert.equal(await w.room.commitOf(BASE_REF), parent);
  assert.equal(await w.room.commitOf('HEAD^'), parent);
  assert.equal(await readFile(path.join(w.room.files, 'a.test'), 'utf8'), 't');
});

test('a refusal from the code host at merge time is treated as the parent branch moved on', async () => {
  const w = await world();
  w.deps.codeHost.merge = async (number) => {
    throw new HeadMoved(number);
  };
  assert.partialDeepStrictEqual(await mergeStep(w.deps)(w.context), verifying);
  assert.equal(await w.evidence.latest('merge'), null);
});
