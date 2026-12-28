/** What a merge does to `main`, and when it is refused. */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { git } from '#packages/git-room/git.ts';
import { request, setup } from './test-setup.ts';

test('a merge moves the parent branch to the approved commit', async () => {
  const { host, head, push } = await setup();
  const { number } = await host.openPullRequest(request);
  assert.equal(await host.merge(number, head), head);
  assert.equal(await host.parentCommit(), head);
  await push('later.txt');
  const merged = await host.getPullRequest(number);
  assert.deepEqual([merged.state, merged.headCommit], ['merged', head]);
});

test('a merge is refused when the branch moved after approval, and the parent branch stays', async () => {
  const { host, head, push, start } = await setup();
  const { number } = await host.openPullRequest(request);
  await push('c.txt');
  await assert.rejects(host.merge(number, head), HeadMoved);
  assert.equal(await host.parentCommit(), start);
});

test('a merge is refused when the parent branch moved on, and the parent branch stays', async () => {
  const { host, room, head, push, start } = await setup();
  const { number } = await host.openPullRequest(request);
  await room.checkout(start);
  const newParent = await push('other.txt', 'main');
  await assert.rejects(host.merge(number, head), HeadMoved);
  assert.equal(await host.parentCommit(), newParent);
});

test('a second merge of the same pull request returns the same commit', async () => {
  const { host, head, start } = await setup();
  const { number } = await host.openPullRequest(request);
  await host.merge(number, head);
  assert.equal(await host.merge(number, head), head);
  await assert.rejects(host.merge(number, start), HeadMoved);
});

test('a comment is kept in the record, and a closed pull request cannot be merged', async () => {
  const { host, head, remotePath } = await setup();
  const { number, url } = await host.openPullRequest(request);
  await host.comment(number, 'first');
  await host.comment(number, 'second');
  const record = JSON.parse(await readFile(new URL(url), 'utf8'));
  assert.deepEqual(record.comments, [{ text: 'first' }, { text: 'second' }]);
  await writeFile(new URL(url), JSON.stringify({ ...record, state: 'closed' }));
  await assert.rejects(host.merge(number, head), { name: 'PullRequestClosed' });
  const parent = await git(['--git-dir', remotePath, 'rev-parse', 'refs/heads/main']);
  assert.notEqual(parent.trim(), head);
});
