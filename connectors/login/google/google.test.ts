/** Google login: the good path and the PKCE parameters. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { fakeGoogle, idToken, SECRET } from './fake-google.ts';

const ATTEMPT: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };
const CALLBACK = new URL('http://localhost/callback?code=test-code&state=s');

test('a good token gives the subject, email and name', async () => {
  const token = idToken({ sub: '123', nonce: 'n' });
  const { login, posts } = fakeGoogle(token);
  const person = await login.finish(CALLBACK, ATTEMPT);
  assert.deepEqual(person, { subject: '123', email: 'ada@example.com', name: 'Ada Lovelace' });
  assert.deepEqual(Object.fromEntries(posts[0] ?? []), {
    code: 'test-code',
    client_id: 'test-client',
    client_secret: SECRET,
    redirect_uri: 'http://localhost/callback',
    grant_type: 'authorization_code',
    code_verifier: 'v',
  });
});

test('startUrl carries state, nonce, challenge and method', () => {
  const { login } = fakeGoogle('');
  const url = new URL(login.startUrl(ATTEMPT));
  assert.equal(url.searchParams.get('state'), 's');
  assert.equal(url.searchParams.get('nonce'), 'n');
  assert.equal(url.searchParams.get('prompt'), 'select_account');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(url.searchParams.has('code_challenge'));
  assert.ok(!url.searchParams.has('verifier'));
});

test('the challenge is the base64url SHA-256 of the verifier', () => {
  const attempt: SignInTry = {
    state: 's',
    nonce: 'n',
    verifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  };
  const { login } = fakeGoogle('');
  const url = new URL(login.startUrl(attempt));
  assert.equal(
    url.searchParams.get('code_challenge'),
    'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
  );
});

test('startUrl escapes the hint and preserves the domain', () => {
  const { login } = fakeGoogle('');
  const address = login.startUrl(ATTEMPT, 'ada+x@example.com&hd=evil');
  const url = new URL(address);
  assert.equal(url.searchParams.get('login_hint'), 'ada+x@example.com&hd=evil');
  assert.equal(url.searchParams.get('hd'), 'example.com');
});

test('an email Google sends in mixed case is given in lower case', async () => {
  const { login } = fakeGoogle(idToken({ email: 'Ada@Example.com', nonce: 'n' }));
  assert.equal((await login.finish(CALLBACK, ATTEMPT)).email, 'ada@example.com');
});
