import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionsView, TestView } from '#contracts/api/connections.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { bob, setup } from './test-rig/fixtures.ts';
import { APP, GRANT, link, TOKEN, URL_ONE } from './test-rig/test-services.ts';

const choice = { url: URL_ONE, token: TOKEN, projectId: 'p1', personId: 'u1' };

const repo = { repositoryId: 11 };

async function connected() {
  const all = setup();
  all.saved.app = APP;
  await all.call('POST /pulse', { body: choice });
  all.saved.repos.set('ann', [link(1, 11, 'good')]);
  all.saved.grants.set('ann', GRANT);
  all.calls.length = 0;
  return all;
}

test('the page shows this person only their own connections and assignments', async () => {
  const { call, saved } = await connected();
  const at = '2026-01-01T00:00:00.000Z';
  const card = { ticketId: 'P-1', title: 'x', assigned: true, runId: null, reason: null, at };
  saved.assignments.push({ ...card, userId: 'ann', outcome: 'seen' });
  saved.assignments.push({ ...card, userId: 'bob', outcome: 'pending' });
  const mine = (await call('GET ')) as ConnectionsView;
  assert.equal(mine.pulse?.projectName, 'Factory');
  assert.equal(mine.repos[0]?.repo, 'good');
  assert.deepEqual(mine.pulseUrls, [URL_ONE, 'https://pulse-uat.test']);
  assert.deepEqual(mine.assignments, [saved.assignments[0]]);
  const other = (await call('GET ', { me: bob })) as ConnectionsView;
  assert.deepEqual([other.pulse, other.repos, other.canAddRepos], [null, [], false]);
  assert.deepEqual(other.assignments, [saved.assignments[1]]);
});

test('no answer holds a token, a secret or a key', async () => {
  const { call } = await connected();
  const asked = [
    'GET ',
    'GET /github/app-form',
    'GET /github/repos',
    'POST /pulse/projects',
    'POST /pulse/people',
    'POST /pulse',
    'POST /pulse/test',
    'POST /github/test',
  ];
  for (const at of asked) {
    const text = JSON.stringify((await call(at, { body: { ...choice, ...repo } })) ?? null);
    for (const secret of [TOKEN, GRANT.token, APP.clientSecret, APP.privateKey, 'ghs-token']) {
      assert.ok(!text.includes(secret), `${at} shows ${secret}`);
    }
  }
});

test('the test buttons make a real call and say what is wrong', async () => {
  const { call, calls, broken } = await connected();
  const pulse = async (me = {}) => (await call('POST /pulse/test', me)) as TestView;
  const github = async (me = {}) =>
    (await call('POST /github/test', { body: repo, ...me })) as TestView;
  assert.deepEqual([(await pulse()).ok, (await github()).ok], [true, true]);
  assert.deepEqual(calls, [
    ['people', URL_ONE, 'p1'],
    ['repoToken', 'good'],
  ]);
  broken.with = new PulseRefused('Pulse did not accept this token');
  assert.deepEqual(await pulse(), { ok: false, note: 'Pulse did not accept this token' });
  broken.with = new GitHubRefused('The App is not installed');
  assert.deepEqual(await github(), { ok: false, note: 'The App is not installed' });
  assert.equal((await pulse({ me: bob })).ok, false);
  assert.match((await github({ me: bob })).note, /not one of your connected/);
  broken.with = new Error(`socket closed for ${TOKEN} ghs-token`);
  for (const view of [await pulse(), await github()]) {
    assert.equal(view.ok, false);
    assert.doesNotMatch(view.note, /pulse-token|ghs-token|socket/);
  }
});
