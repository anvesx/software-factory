/** A token for one repo: signed for, limited, remembered, and never shared between repos. */
import assert from 'node:assert/strict';
import { createVerify } from 'node:crypto';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { app, connected, keys, link } from '../test-rig/fixtures.ts';

/** Gives token-1, token-2, …, each valid for an hour of the test's clock. */
async function tokens(t: TestContext, fail: { next: boolean } = { next: false }) {
  let made = 0;
  let now = () => new Date();
  const parts = await connected(t, () => ({ method, path }) => {
    if (method !== 'POST' || path !== '/app/installations/77/access_tokens') return;
    if (fail.next) return { status: 502, json: { message: 'Bad gateway' } };
    const expires = new Date(now().getTime() + 3_600_000).toISOString().replace('.000Z', 'Z');
    return { status: 201, json: { token: `token-${++made}`, expires_at: expires } };
  });
  now = parts.now;
  return parts;
}

const decode = (part = '') => JSON.parse(Buffer.from(part, 'base64url').toString());

test('the App signs for itself with its own key', async (t) => {
  const { account, asked, now } = await tokens(t);
  assert.equal(await account.repoToken(app, link('site', 11)), 'token-1');
  const [, jwt = ''] = /^Bearer (.+)$/.exec(asked[0]?.login ?? '') ?? [];
  const [head, claims, signature = ''] = jwt.split('.');
  const signed = createVerify('RSA-SHA256').update(`${head}.${claims}`);
  assert.equal(signed.verify(keys.publicKey, signature, 'base64url'), true);
  assert.equal(decode(head).alg, 'RS256');
  const seconds = now().getTime() / 1000;
  assert.deepEqual(decode(claims), { iat: seconds - 60, exp: seconds + 540, iss: app.clientId });
});

test('the token is for one repo and only what a run needs', async (t) => {
  const { account, asked } = await tokens(t);
  await account.repoToken(app, link('site', 11));
  assert.deepEqual(asked[0]?.body, {
    repository_ids: [11],
    permissions: {
      contents: 'write',
      workflows: 'write',
      pull_requests: 'write',
      checks: 'read',
      statuses: 'read',
    },
  });
});

test('it is remembered until 10 minutes before its end', async (t) => {
  const { account, asked, pass } = await tokens(t);
  const get = () => account.repoToken(app, link('site', 11));
  assert.equal(await get(), 'token-1');
  pass(49);
  assert.equal(await get(), 'token-1');
  pass(2);
  assert.equal(await get(), 'token-2');
  assert.equal(asked.length, 2);
});

test('many calls at once ask GitHub once, and repos are never mixed up', async (t) => {
  const { account, asked } = await tokens(t);
  const calls = Array.from({ length: 10 }, async (_, i) => {
    await wait(i % 3);
    return account.repoToken(app, i % 2 ? link('site', 11) : link('shop', 12));
  });
  const got = await Promise.all(calls);
  assert.equal(asked.length, 2);
  assert.deepEqual([new Set(got).size, got[0] === got[1]], [2, false]);
});

test('a failed request is not remembered', async (t) => {
  const fail = { next: true };
  const { account } = await tokens(t, fail);
  await assert.rejects(account.repoToken(app, link('site', 11)), /502/);
  fail.next = false;
  assert.equal(await account.repoToken(app, link('site', 11)), 'token-1');
});
