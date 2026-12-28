/** Google login: refusals for error callbacks, failed token requests and requests that hang. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { CALLBACK as CB, fakeGoogle, idToken, SECRET } from './fake-google.ts';

const A: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };

test('a callback with error=access_denied is refused', async () => {
  const cb = new URL('http://localhost/callback?error=access_denied&state=s');
  const { login, posts } = fakeGoogle(idToken({ nonce: 'n' }));
  await assert.rejects(() => login.finish(cb, A), /Google reported an error/);
  assert.equal(posts.length, 0);
});

test('a token answer of 400 is refused without leaking secret or code', async () => {
  const { login } = fakeGoogle('', 400);
  try {
    await login.finish(CB, A);
    assert.fail('should have refused');
  } catch (e) {
    assert.ok(e instanceof Error);
    assert.ok(!e.message.includes(SECRET));
    assert.ok(!e.message.includes('test-code'));
  }
});

test('the token request and the key request both have a deadline', async () => {
  const { login, signals } = fakeGoogle(idToken());
  await login.finish(CB, A);
  assert.equal(signals.length, 2);
  assert.ok(signals.every((signal) => signal instanceof AbortSignal));
});

test('a request that runs into the deadline refuses the sign-in', async (t) => {
  t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort());
  const { login } = fakeGoogle(idToken());
  await assert.rejects(login.finish(CB, A), LoginRefused);
});
