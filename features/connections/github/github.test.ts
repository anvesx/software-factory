import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Redirect } from '#contracts/api/http.ts';
import { BadRequest, NotAllowed } from '#contracts/api/http.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { setup } from '../test-rig/fixtures.ts';
import { APP, GRANT, link } from '../test-rig/test-services.ts';

const CALLBACK = 'http://factory.test/api/connections/github/callback';
const good = { installationId: 1, repositoryId: 11 };

test('sign-in goes to GitHub and back, and keeps the grant for this person', async () => {
  const { call, calls, saved } = setup();
  await assert.rejects(call('GET /github/start'), NotConnected);
  saved.app = APP;
  const there = new URL(((await call('GET /github/start')) as Redirect).url);
  assert.equal(there.searchParams.get('callback'), CALLBACK);
  assert.equal(there.searchParams.get('verifier'), 'verifier1');
  const state = there.searchParams.get('state') ?? '';
  const back = (await call('GET /github/callback', { query: { code: 'c1', state } })) as Redirect;
  assert.equal(back.url, '/');
  const answer = { code: 'c1', verifier: 'verifier1', callback: CALLBACK };
  const asked = [
    ['finishSignIn', answer],
    ['whoIs', GRANT.token],
  ];
  assert.deepEqual(calls, asked);
  assert.deepEqual([...saved.grants], [['ann', GRANT]]);
  assert.deepEqual([...saved.accounts], [['ann', { id: 501, login: 'ann-gh' }]]);
  assert.equal(((await call('GET ')) as ConnectionsView).canAddRepos, true);
});

test('a person who said no at GitHub gets a refusal and no grant', async () => {
  const { call, calls, saved } = setup();
  saved.app = APP;
  const there = new URL(((await call('GET /github/start')) as Redirect).url);
  const state = there.searchParams.get('state') ?? '';
  const query = { error: 'access_denied', state };
  await assert.rejects(call('GET /github/callback', { query }), BadRequest);
  assert.deepEqual([calls, saved.grants.size], [[], 0]);
  const forged = { error: 'access_denied', state: 'forged' };
  await assert.rejects(call('GET /github/callback', { query: forged }), NotAllowed);
});

test('the repo list needs a sign-in and shows why a repo cannot be used', async () => {
  const { call, saved } = setup();
  saved.app = APP;
  await assert.rejects(call('GET /github/repos'), NotConnected);
  saved.grants.set('ann', GRANT);
  const view = (await call('GET /github/repos')) as { repos: object[]; installUrl: string };
  assert.deepEqual(view.repos, [
    { ...link(1, 11, 'good'), problem: null },
    { ...link(2, 22, 'old'), problem: 'This repo is archived' },
    { ...link(3, 33, 'other', 'dev'), problem: null },
  ]);
  assert.match(view.installUrl, /^https:\/\/github\.com\/apps\/fab\?state=./);
});

test('only a repo GitHub offered to this person, with no problem, is saved', async () => {
  const { call, saved } = setup();
  saved.app = APP;
  await assert.rejects(call('POST /github', { body: good }), NotConnected);
  saved.grants.set('ann', GRANT);
  const bad = [
    { installationId: 2, repositoryId: 11 },
    { installationId: 1, repositoryId: 22 },
    { installationId: 2, repositoryId: 22 },
    { installationId: '1', repositoryId: '11' },
    { installationId: 1 },
    null,
  ];
  for (const body of bad) await assert.rejects(call('POST /github', { body }), BadRequest);
  assert.equal(saved.repos.size, 0);
  await call('POST /github', { body: { ...good, owner: 'evil', repo: 'evil' } });
  assert.deepEqual([...saved.repos], [['ann', [link(1, 11, 'good')]]]);
  assert.equal(saved.grants.size, 1, 'the sign-in is kept, so another repo can be added');
});
