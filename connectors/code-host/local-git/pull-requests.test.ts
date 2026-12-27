/** Opening, numbering and reading pull requests. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { request, setup } from './test-setup.ts';

test('opening a pull request twice for one branch gives the same number', async () => {
  const { host, push } = await setup();
  const first = await host.openPullRequest(request);
  const again = await host.openPullRequest(request);
  await push('c.txt', 'other');
  const other = await host.openPullRequest({ ...request, branch: 'other' });
  assert.deepEqual([first.number, again.number, other.number], [1, 1, 2]);
});

test('opening again gives the open pull request its new title and body', async () => {
  const { host } = await setup();
  await host.openPullRequest(request);
  const again = await host.openPullRequest({ ...request, title: 'New title', body: 'New why' });
  assert.deepEqual([again.title, again.body], ['New title', 'New why']);
  const read = await host.getPullRequest(again.number);
  assert.deepEqual([read.title, read.body], ['New title', 'New why']);
});

test('requests made at the same moment do not share or repeat a number', async () => {
  const { host, push } = await setup();
  await push('c.txt', 'other');
  const branches = ['feature', 'other', 'feature'];
  const opened = await Promise.all(
    branches.map((b) => host.openPullRequest({ ...request, branch: b })),
  );
  assert.deepEqual(
    opened.map((pull) => pull.number),
    [1, 2, 1],
  );
});

test('a pull request for a branch that does not exist is refused', async () => {
  const { host } = await setup();
  const opened = host.openPullRequest({ ...request, branch: 'nowhere' });
  await assert.rejects(opened, { name: 'MissingBranch' });
});

test('a new push to the branch shows in getPullRequest', async () => {
  const { host, push, head } = await setup();
  const opened = await host.openPullRequest(request);
  assert.equal(opened.headCommit, head);
  const next = await push('c.txt');
  assert.equal((await host.getPullRequest(opened.number)).headCommit, next);
});
