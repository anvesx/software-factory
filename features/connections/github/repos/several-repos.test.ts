/** One person connects several repos. Another person can never reach them. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { ConnectionBusy } from '#contracts/api/http.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import { bob, setup } from '../../test-rig/fixtures.ts';
import { APP, GRANT, link } from '../../test-rig/test-services.ts';

const good = { installationId: 1, repositoryId: 11 };
const other = { installationId: 3, repositoryId: 33 };

function signedIn() {
  const rig = setup();
  rig.saved.app = APP;
  rig.saved.grants.set('ann', GRANT);
  return rig;
}

test('repos in two organisations are both saved, each with its default branch', async () => {
  const { call } = signedIn();
  await call('POST /github', { body: good });
  await call('POST /github', { body: other });
  const { repos } = (await call('GET ')) as ConnectionsView;
  assert.deepEqual(repos, [link(1, 11, 'good'), link(3, 33, 'other', 'dev')]);
});

test('adding a repo again leaves one row and keeps the branch the person chose', async () => {
  const { call, saved } = signedIn();
  await call('POST /github', { body: good });
  await call('POST /github/branch', { body: { repositoryId: 11, branch: 'release' } });
  await call('POST /github', { body: good });
  assert.deepEqual(saved.repos.get('ann'), [link(1, 11, 'good', 'release')]);
});

test('a repo in use stays, and another one can still be removed', async () => {
  const { call, saved, live } = signedIn();
  saved.repos.set('ann', [link(1, 11, 'good'), link(3, 33, 'other')]);
  live.add('ann').add('ann org1/good');
  await assert.rejects(call('POST /github/remove', { body: { repositoryId: 11 } }), ConnectionBusy);
  await call('POST /github/remove', { body: { repositoryId: 33 } });
  assert.deepEqual(saved.repos.get('ann'), [link(1, 11, 'good')]);
});

test("one person cannot read, change, test or remove another person's repo", async () => {
  const { call, saved, calls } = signedIn();
  saved.repos.set('ann', [link(1, 11, 'good')]);
  const body = { repositoryId: 11, branch: 'dev' };
  await assert.rejects(call('POST /github/remove', { me: bob, body }), RepoNotConnected);
  await assert.rejects(call('POST /github/branch', { me: bob, body }), RepoNotConnected);
  const tried = (await call('POST /github/test', { me: bob, body })) as { ok: boolean };
  assert.equal(tried.ok, false);
  assert.deepEqual(((await call('GET ', { me: bob })) as ConnectionsView).repos, []);
  assert.deepEqual(saved.repos.get('ann'), [link(1, 11, 'good')]);
  assert.deepEqual(calls, [], 'GitHub is never asked about it');
});
