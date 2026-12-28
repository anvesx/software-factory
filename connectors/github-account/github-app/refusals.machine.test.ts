/** Every call fails with a GitHubRefused that says what to do and holds no secret. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspect } from 'node:util';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { gitHubAccount } from './github-app.ts';
import { app, connected, link, makeClock } from './test-rig/fixtures.ts';

const grant = { token: 'ghu_PERSON', expiresAt: '2026-05-01T18:00:00.000Z' };
const attempt = { code: 'CODE-ONCE', verifier: 'VERIFIER-ONLY', callback: 'http://localhost/cb' };
const calls: Record<string, (account: GitHubAccount) => Promise<unknown>> = {
  createApp: (account) => account.createApp('CODE-ONCE'),
  finishSignIn: (account) => account.finishSignIn(app, attempt),
  whoIs: (account) => account.whoIs(grant),
  repos: (account) => account.repos(grant),
  repoToken: (account) => account.repoToken(app, link('site', 11)),
};
const SECRETS = /CODE-ONCE|VERIFIER-ONLY|ghu_PERSON|CLIENT-SECRET|PRIVATE KEY|eyJ/;

function refusal(expected: RegExp) {
  return (error: unknown) => {
    assert.ok(error instanceof GitHubRefused, inspect(error));
    assert.match(error.message, expected);
    assert.doesNotMatch(inspect(error, { depth: 9, showHidden: true }), SECRETS);
    assert.ok(error.message.length < 500, 'a whole page of HTML is cut off');
    return true;
  };
}

for (const [name, call] of Object.entries(calls)) {
  for (const status of [401, 403, 500]) {
    test(`${name}: GitHub answers ${status} and repeats what we sent`, async (t) => {
      const { account } = await connected(t, () => ({ login, body, path }) => {
        const message = `${path} ${login} ${JSON.stringify(body)} ${'x'.repeat(900)}`;
        return { status, json: { message } };
      });
      await assert.rejects(call(account), refusal(new RegExp(String(status))));
    });
  }

  test(`${name}: a page that is not JSON`, async (t) => {
    const { account } = await connected(t, () => () => ({ json: '<html>Down for maintenance' }));
    await assert.rejects(call(account), refusal(/GitHub/));
  });

  test(`${name}: an answer without the fields we need`, async (t) => {
    const { account } = await connected(t, () => () => ({ json: {} }));
    await assert.rejects(call(account), refusal(/GitHub/));
  });

  test(`${name}: GitHub cannot be reached`, async () => {
    const closed = 'http://127.0.0.1:9';
    const account = gitHubAccount({ now: makeClock().now, apiUrl: closed, webUrl: closed });
    await assert.rejects(call(account), refusal(/reach/i));
  });
}

test('a broken App key is refused without showing it', async (t) => {
  const { account, asked } = await connected(t, () => () => undefined);
  const broken = { ...app, privateKey: '-----BEGIN RSA PRIVATE KEY-----\nCODE-ONCE\n' };
  await assert.rejects(account.repoToken(broken, link('site', 11)), refusal(/key/i));
  assert.equal(asked.length, 0);
});

test('an expired sign-in at GitHub tells the person to connect again', async (t) => {
  const { account } = await connected(t, () => () => ({ status: 401, json: {} }));
  await assert.rejects(account.repos(grant), refusal(/answered 401\. Connect GitHub again\./));
});
