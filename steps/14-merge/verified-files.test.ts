/** The pull-request record is unsigned, so the commit it names must hold the verified files. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { git } from '#packages/git-room/git.ts';
import { GitRoom } from '#packages/git-room/room.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { mergeStep } from './merge.ts';
import { BRANCH } from './test-code-host.ts';
import { LINES, world } from './test-world.ts';

type World = Awaited<ReturnType<typeof world>>;

const inRemote = async (url: string, ...args: string[]) =>
  (await git(['--git-dir', url, ...args])).trim();

/** A commit the run's rooms have never seen, named by both the branch and the record. */
async function substitute(w: World) {
  const other = await GitRoom.open(await tempDir(), w.url);
  await other.checkout(w.patch.base);
  await other.write([{ path: 'a.txt', content: 'unapproved replacement\n' }]);
  const head = await other.commit('Substitute the change');
  await other.git('push', '-q', '--force', w.url, `${head}:refs/heads/${BRANCH}`);
  const { base, patchId } = w.patch;
  const record = { number: 1, url: 'local/1', headCommit: head, base, patchId };
  await w.evidence.add('pull-request', record);
  return head;
}

async function refused(w: World) {
  const result = await mergeStep(w.deps)(w.context);
  assert.partialDeepStrictEqual(result, { kind: 'needs-access' });
  assert.match(result.kind === 'needs-access' ? result.what : '', /local\/1/);
  assert.equal(await w.evidence.latest('merge'), null);
  assert.deepEqual(w.closed, []);
}

test('a record and branch that name other files are not merged', async () => {
  const w = await world();
  await substitute(w);
  await refused(w);
  assert.equal(await inRemote(w.url, 'rev-parse', 'refs/heads/main'), w.patch.base);
});

test('other files that are already merged are not recorded as this run', async () => {
  const w = await world();
  const head = await substitute(w);
  await w.deps.codeHost.merge(1, head);
  await refused(w);
});

test('a crash retry still works after the merged branch was deleted', async () => {
  const w = await world();
  await w.deps.codeHost.merge(1, w.patch.commit);
  await inRemote(w.url, 'update-ref', '-d', `refs/heads/${BRANCH}`);
  assert.equal((await mergeStep(w.deps)(w.context)).kind, 'done');
});

test('a change replayed on a newer parent branch merges once the branch holds it', async () => {
  const w = await world();
  await w.moveParent(LINES.replace('nine', 'NINE'));
  const step = mergeStep(w.deps);
  assert.partialDeepStrictEqual(await step(w.context), { sendBackTo: 'verifying' });
  const next = await w.evidence.latest('patch');
  assert.ok(next);
  const passed = { runId: 'run-1', base: next.base, tree: next.tree, passed: true };
  await w.evidence.add('verify-result', await w.deps.signer.sign(passed));
  await w.room.git('push', '-q', '--force', w.url, `${next.commit}:refs/heads/${BRANCH}`);
  const { commit: headCommit, base, patchId } = next;
  const record = { number: 1, url: 'local/1', headCommit, base, patchId };
  await w.evidence.add('pull-request', record);
  assert.equal((await step(w.context)).kind, 'done');
  assert.equal(await inRemote(w.url, 'rev-parse', 'main^{tree}'), next.tree);
});
