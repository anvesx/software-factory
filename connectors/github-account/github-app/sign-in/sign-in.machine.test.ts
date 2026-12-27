/** Creating the App and signing a person in to it. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { app, connected } from '../test-rig/fixtures.ts';

const VERIFIER = 'a-long-random-verifier-that-only-we-know-0123456789';
const CALLBACK = 'http://localhost:4310/connect/github/callback';
const answer = { code: 'one-time-code', verifier: VERIFIER, callback: CALLBACK };

test('the App comes back from the code GitHub sends', async (t) => {
  const { account } = await connected(t, () => ({ method, path }) => {
    if (method !== 'POST' || path !== '/app-manifests/the-code/conversions') return;
    const json = {
      id: app.id,
      slug: app.slug,
      client_id: app.clientId,
      client_secret: app.clientSecret,
      pem: app.privateKey,
    };
    return { status: 201, json };
  });
  assert.deepEqual(await account.createApp('the-code'), app);
});

test('the sign-in address holds the hashed verifier, never the verifier', async (t) => {
  const { account, url } = await connected(t, () => () => undefined);
  const address = account.signInUrl(app, {
    state: 'a b&c',
    verifier: VERIFIER,
    callback: CALLBACK,
  });
  assert.ok(address.startsWith(`${url}/login/oauth/authorize?`));
  assert.deepEqual(Object.fromEntries(new URL(address).searchParams), {
    client_id: app.clientId,
    redirect_uri: CALLBACK,
    state: 'a b&c',
    code_challenge: createHash('sha256').update(VERIFIER).digest('base64url'),
    code_challenge_method: 'S256',
  });
  const install = new URL(account.installUrl(app, 'a b&c'));
  assert.equal(install.pathname, '/apps/our-factory/installations/new');
  assert.equal(install.searchParams.get('state'), 'a b&c');
});

for (const [name, extra, expiresAt] of [
  ['its own end time', { expires_in: 3600 }, '2026-05-01T11:00:00.000Z'],
  ['8 hours when GitHub names none', {}, '2026-05-01T18:00:00.000Z'],
] as const) {
  test(`a finished sign-in lasts ${name}`, async (t) => {
    const { account, asked } = await connected(
      t,
      () =>
        ({ path }) =>
          path === '/login/oauth/access_token'
            ? { json: { access_token: 'ghu_person', token_type: 'bearer', scope: '', ...extra } }
            : undefined,
    );
    const grant = await account.finishSignIn(app, answer);
    assert.equal(grant.token, 'ghu_person');
    assert.equal(new Date(grant.expiresAt).toISOString(), expiresAt);
    assert.deepEqual(asked[0]?.body, {
      client_id: app.clientId,
      client_secret: app.clientSecret,
      code: 'one-time-code',
      redirect_uri: CALLBACK,
      code_verifier: VERIFIER,
    });
  });
}

test('a used code is refused, though GitHub answers 200', async (t) => {
  const error = { error: 'bad_verification_code', error_description: 'The code is incorrect.' };
  const { account } = await connected(t, () => () => ({ json: error }));
  await assert.rejects(account.finishSignIn(app, answer), (thrown) => {
    assert.match((thrown as Error).message, /sign in|connect/i, 'it says what to do');
    return thrown instanceof GitHubRefused;
  });
});
