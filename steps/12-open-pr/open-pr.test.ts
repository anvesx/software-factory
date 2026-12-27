import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setUp } from './fixtures.ts';

const BRANCH = 'factory/V1-900';

async function ready(title?: string, onCommit?: () => void) {
  const set = await setUp(title, onCommit);
  const planHash = await set.approve();
  const patch = await set.patch('new\n');
  await set.verify(patch.tree);
  return { ...set, planHash, made: patch };
}

test('the branch holds one commit on top of base, with the verified tree and every label', async () => {
  const set = await ready();
  assert.equal((await set.step(set.context)).kind, 'done');
  const shown = await set.onRemote('log', '--format=%T|%P|%an <%ae>|%cn <%ce>%n%B', BRANCH, '-1');
  const who = 'Factory <factory@localhost>';
  assert.equal(
    shown.trim(),
    `${set.made.tree}|${set.remote.commit}|${who}|${who}\nV1-900 Fix the total\n\n` +
      'Ticket: V1-900\nRequested-by: asha@example.com\nApproved-by: ana\nRun: run-1\n' +
      `Evidence: ${set.planHash}\nModel: codex`,
  );
  const tip = (await set.onRemote('rev-parse', BRANCH)).trim();
  const pushed = { headCommit: tip, base: set.remote.commit, patchId: 'new\n' };
  const record = { number: 1, url: 'test://pr/1', ...pushed };
  assert.deepEqual(await set.evidence.latest('pull-request'), record);
  const body = set.host.opened[0]?.body ?? '';
  for (const part of [/Round the total/, /src\/total\.ts/, /A person approved this plan/]) {
    assert.match(body, part);
  }
  assert.doesNotMatch(body, /adds more/);
});

test('a second run opens no second pull request and pushes nothing', async () => {
  const set = await ready();
  await set.step(set.context);
  const tip = await set.onRemote('rev-parse', BRANCH);
  assert.equal((await set.step(set.context)).kind, 'done');
  assert.equal(await set.onRemote('rev-parse', BRANCH), tip);
  assert.equal(set.host.opened.length, 1);
  assert.equal((await set.evidence.all('pull-request')).length, 1);
});

test('a new patch updates the same branch', async () => {
  const set = await ready();
  await set.step(set.context);
  const next = await set.patch('newer\n');
  await set.verify(next.tree);
  const plan = { summary: 'Round it twice', steps: ['Round'], paths: ['src'] };
  await set.approve(plan);
  await set.step(set.context);
  assert.match(set.host.opened[0]?.body ?? '', /Round it twice/);
  assert.equal(await set.onRemote('show', `${BRANCH}:src/total.ts`), 'newer\n');
  assert.equal((await set.onRemote('rev-parse', `${BRANCH}^`)).trim(), set.remote.commit);
  assert.equal(set.host.opened.length, 1);
  assert.equal((await set.evidence.latest('pull-request'))?.patchId, 'newer\n');
});
