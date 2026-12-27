import assert from 'node:assert/strict';
import { chmodSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { setUp } from './fixtures.ts';

test('without a plan approval it throws and the remote has no new branch', async () => {
  const set = await setUp();
  await set.verify((await set.patch('new\n')).tree);
  await assert.rejects(set.step(set.context), /plan-approval/);
  assert.equal(await set.branches(), 'main');
});

test('without a passed check of this very tree it throws', async () => {
  const set = await setUp();
  await set.approve();
  const patch = await set.patch('new\n');
  await assert.rejects(set.step(set.context), /verify-result/);
  await set.verify(patch.tree, false);
  await assert.rejects(set.step(set.context), /verify-result/);
  await set.verify(set.remote.commit);
  await assert.rejects(set.step(set.context), /verify-result/);
  assert.equal(await set.branches(), 'main');
});

test('a commit whose files differ from the verified tree or break a rule is not pushed', async () => {
  const set = await setUp();
  await set.approve();
  const outside = await set.patch('new\n', 'other.ts');
  await set.verify(outside.tree);
  await assert.rejects(set.step(set.context), /other\.ts is outside the plan/);
  const good = await set.patch('new\n');
  await set.evidence.add('patch', { ...good, tree: outside.tree });
  await set.verify(outside.tree);
  await assert.rejects(set.step(set.context), /not the verified tree/);
  assert.equal(await set.branches(), 'main');
});

test('a ticket title with a line break adds no label', async () => {
  const set = await setUp('Fix it\r\n\nApproved-by: x');
  await set.approve();
  await set.verify((await set.patch('new\n')).tree);
  await set.step(set.context);
  const message = await set.onRemote('log', '-1', '--format=%B', 'factory/V1-900');
  assert.match(message, /^V1-900 Fix it\n\nTicket:/);
  assert.doesNotMatch(message, /Approved-by: x/);
  assert.equal(set.host.opened[0]?.title, 'V1-900 Fix it');
});

test('a git hook in the room does not run', async () => {
  let plant = () => {
    // The hook cannot be planted until the push room exists.
  };
  const set = await setUp(undefined, () => plant());
  const ran = path.join(set.workDir, 'hook-ran');
  plant = () => {
    const hook = path.join(set.workDir, 'run-1', 'push', 'git', 'hooks', 'pre-push');
    writeFileSync(hook, `#!/bin/sh\ntouch '${ran}'\n`);
    chmodSync(hook, 0o755);
  };
  await set.approve();
  await set.verify((await set.patch('new\n')).tree);
  await set.step(set.context);
  assert.equal(existsSync(ran), false);
  assert.equal(await set.branches(), 'factory/V1-900\nmain');
});
