/** After step 14 replays a change on a newer main, the pull request must get the replayed commit. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replay } from '#packages/git-room/patch.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { setUp } from './fixtures.ts';

const BRANCH = 'factory/V1-900';

test('a replayed patch is pushed again, and the record names the new commit and base', async () => {
  const set = await setUp();
  await set.approve();
  const made = await set.patch('new\n');
  await set.verify(made.tree);
  await set.step(set.context);

  const where = { workDir: set.workDir, runId: 'run-1', remoteUrl: set.remote.url };
  const room = await openRunRoom({ ...where, name: 'build' });
  await room.checkout(set.remote.commit);
  await room.write([{ path: 'other.ts', content: 'other work\n' }]);
  const base = await room.commit('Other work');
  await room.git('push', '-q', set.remote.url, `${base}:refs/heads/main`);
  const commit = await replay(room, made, base);
  assert.ok(commit);
  const tree = await room.treeOf(commit);
  assert.notEqual(tree, made.tree);
  await set.evidence.add('patch', { ...made, base, commit, tree });
  await set.verify(tree, true, base);

  assert.equal((await set.step(set.context)).kind, 'done');
  const shown = await set.onRemote('log', '-1', '--format=%H|%T|%P', BRANCH);
  const [headCommit, ...held] = shown.trim().split('|');
  assert.deepEqual(held, [tree, base]);
  const record = { number: 1, url: 'test://pr/1', headCommit, base, patchId: made.patchId };
  assert.deepEqual(await set.evidence.latest('pull-request'), record);
  assert.equal(set.host.opened.length, 1);
});
