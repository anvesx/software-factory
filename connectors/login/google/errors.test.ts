/** Google login: refusals for error callbacks and failed token requests. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { fakeGoogle, idToken, SECRET } from './fake-google.ts';

const A: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };

test('a callback with error=access_denied is refused', async () => {
  const cb = new URL('http://localhost/callback?error=access_denied&state=s');
  const { login, posts } = fakeGoogle(idToken({ nonce: 'n' }));
  await assert.rejects(() => login.finish(cb, A), /Google reported an error/);
  assert.equal(posts.length, 0);
});

test('a token answer of 400 is refused without leaking secret or code', async () => {
  const CB = new URL('http://localhost/callback?code=test-code&state=s');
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
