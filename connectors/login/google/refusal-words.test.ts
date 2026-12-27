/** Google login: each thing that can be wrong is refused with its own reason. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { CALLBACK, fakeGoogle, idToken, NOW } from './fake-google.ts';
import { googleLogin } from './google.ts';

const attempt: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };
const finish = (token: string, status?: number) =>
  fakeGoogle(token, status).login.finish(CALLBACK, attempt);

const refusedTokens: [string, string, RegExp][] = [
  ['a fourth part', `${idToken()}.more`, /the id token could not be read/],
  ['no nonce', idToken({ nonce: undefined }), /has no nonce/],
  ['a nonce that is a number', idToken({ nonce: 5 }), /has no nonce/],
  ['an empty nonce', idToken({ nonce: '' }), /has no nonce/],
  ['no email', idToken({ email: undefined }), /has no email/],
  ['an empty email', idToken({ email: '' }), /has no email/],
  ['an email that is a number', idToken({ email: 7 }), /has no email/],
];
for (const [what, token, reason] of refusedTokens)
  test(`a token with ${what} is refused`, () => assert.rejects(finish(token), reason));

test('a name that is not text falls back to the email', async () => {
  assert.equal((await finish(idToken({ name: 5 }))).name, 'ada@example.com');
});

test("a refusal at Google's token address names the status", async () => {
  await assert.rejects(finish('', 503), /token address answered 503/);
});

test('a callback without a code is refused before Google is asked', async () => {
  const { login, posts } = fakeGoogle(idToken());
  const callback = new URL('http://localhost/callback?state=s');
  await assert.rejects(login.finish(callback, attempt), /the callback has no code/);
  assert.equal(posts.length, 0);
});

/** A Google whose two addresses give the answers a test chooses. */
const loginWith = (tokenAnswer: object, keysStatus: number) =>
  googleLogin({
    clientId: 'test-client',
    clientSecret: 'secret',
    redirectUrl: 'http://localhost/callback',
    now: () => NOW,
    fetch: async (input) =>
      String(input).endsWith('/token')
        ? Response.json(tokenAnswer)
        : Response.json({ keys: [] }, { status: keysStatus }),
  });

test('an answer without an id token is refused', async () => {
  const login = loginWith({ access_token: 'a' }, 200);
  await assert.rejects(login.finish(CALLBACK, attempt), /Google sent no id token/);
});

test("a refusal at Google's key address names the status", async () => {
  const login = loginWith({ id_token: idToken() }, 503);
  await assert.rejects(login.finish(CALLBACK, attempt), /key address answered 503/);
});
