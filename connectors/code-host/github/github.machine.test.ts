import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Answers } from './fake-github.ts';
import { connect, PULLS, pull, TOKEN } from './fake-github.ts';

const OPEN_FOR_BRANCH = `GET ${PULLS}?head=acme:factory/totals&state=open`;
const REQUEST = { branch: 'factory/totals', title: 'Add totals', body: 'Adds the totals row.' };

test('a pull request opens with the right head, base, title and body', async (t) => {
  const answers: Answers = { [OPEN_FOR_BRANCH]: [200, []], [`POST ${PULLS}`]: [201, pull(7)] };
  const { host, asked } = await connect(t, answers);

  assert.deepEqual(await host.openPullRequest(REQUEST), {
    number: 7,
    url: 'https://github.com/acme/shop/pull/7',
    branch: 'factory/totals',
    base: 'main',
    title: 'Add totals',
    body: 'Adds the totals row.',
    headCommit: 'aaa111',
    state: 'open',
  });
  const posted = asked.at(-1);
  const sent = { head: 'factory/totals', base: 'main', title: REQUEST.title, body: REQUEST.body };
  assert.deepEqual(posted?.body, sent);
  assert.equal(posted?.headers.authorization, `Bearer ${TOKEN}`);
  assert.equal(posted?.headers.accept, 'application/vnd.github+json');
  assert.equal(posted?.headers['x-github-api-version'], '2022-11-28');
});

test('an open pull request for the branch gets the new title and text', async (t) => {
  const update = `PATCH ${PULLS}/4`;
  const answers: Answers = { [OPEN_FOR_BRANCH]: [200, [pull(4)]], [update]: [200, pull(4)] };
  const { host, asked } = await connect(t, answers);
  assert.equal((await host.openPullRequest(REQUEST)).number, 4);
  assert.deepEqual(
    asked.map((a) => a.route),
    [OPEN_FOR_BRANCH, update],
  );
  const { title, body } = REQUEST;
  assert.deepEqual(asked.at(-1)?.body, { title, body, base: 'main' });
});

test('a merged pull request reads as merged and a closed one as closed', async (t) => {
  const { host } = await connect(t, {
    [`GET ${PULLS}/1`]: [200, pull(1, { state: 'closed', merged_at: '2026-12-26T10:00:00Z' })],
    [`GET ${PULLS}/2`]: [200, pull(2, { state: 'closed', body: null })],
  });
  assert.equal((await host.getPullRequest(1)).state, 'merged');
  const closed = await host.getPullRequest(2);
  assert.deepEqual([closed.state, closed.body], ['closed', '']);
});

test('the remote holds the token, the parent branch has a commit and a comment is posted', async (t) => {
  const { host, asked } = await connect(t, {
    'GET /repos/acme/shop/git/ref/heads/main': [200, { object: { sha: 'bbb222' } }],
    'POST /repos/acme/shop/issues/7/comments': [201, { id: 1 }],
  });
  assert.equal(host.remoteUrl, `https://x-access-token:${TOKEN}@github.com/acme/shop.git`);
  assert.equal(await host.parentCommit(), 'bbb222');
  await host.comment(7, 'Tests pass.');
  assert.deepEqual(asked.at(-1)?.body, { body: 'Tests pass.' });
});
