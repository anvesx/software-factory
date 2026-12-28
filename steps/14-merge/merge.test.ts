import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EvidenceKind } from '#contracts/handoff/evidence.ts';
import { git } from '#packages/git-room/git.ts';
import { mergeStep } from './merge.ts';
import { BRANCH, PARENT_BRANCH } from './test-code-host.ts';
import { world } from './test-world.ts';

const inRemote = async (url: string, ref: string) =>
  (await git(['--git-dir', url, 'rev-parse', ref])).trim();

test('an approved, checked change lands on the parent branch with the same tree and closes the ticket', async () => {
  const w = await world();
  const step = mergeStep(w.deps);
  assert.equal((await step(w.context)).kind, 'done');
  assert.equal(await inRemote(w.url, `${PARENT_BRANCH}^{tree}`), w.patch.tree);
  assert.equal((await w.evidence.latest('merge'))?.commit, await inRemote(w.url, PARENT_BRANCH));
  assert.deepEqual(w.closed, ['V1-900']);
  assert.equal((await step(w.context)).kind, 'done');
  assert.equal((await w.evidence.all('merge')).length, 1);
});

const proofs: [EvidenceKind, RegExp][] = [
  ['plan-approval', /plan-approval/],
  ['verify-result', /verify-result/],
  ['merge-approval', /merge-approval/],
  ['pull-request', /pull-request/],
];
for (const [kind, named] of proofs) {
  test(`without ${kind} the step throws and the parent branch stays`, async () => {
    const w = await world(kind);
    await assert.rejects(mergeStep(w.deps)(w.context), named);
    assert.equal(await inRemote(w.url, PARENT_BRANCH), w.patch.base);
    assert.deepEqual(w.closed, []);
  });
}

test('a branch someone else pushed to is not merged', async () => {
  const w = await world();
  await w.room.write([{ path: 'b.txt', content: 'sneaked in' }]);
  const extra = await w.room.commit('Extra');
  await w.room.git('push', '-q', w.url, `${extra}:refs/heads/${BRANCH}`);
  assert.equal((await mergeStep(w.deps)(w.context)).kind, 'needs-access');
  assert.equal(await inRemote(w.url, PARENT_BRANCH), w.patch.base);
});

test('a crash after the merge and before the record records the same commit', async () => {
  const w = await world();
  const add = w.evidence.add.bind(w.evidence);
  w.evidence.add = async () => {
    throw new Error('crash');
  };
  await assert.rejects(mergeStep(w.deps)(w.context), /crash/);
  const landed = await inRemote(w.url, PARENT_BRANCH);
  w.evidence.add = add;
  assert.equal((await mergeStep(w.deps)(w.context)).kind, 'done');
  assert.equal((await w.evidence.latest('merge'))?.commit, landed);
  assert.deepEqual(w.closed, ['V1-900']);
});
