/** Google login: refusals for state, nonce, subject. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { fakeGoogle, idToken, SECRET } from './fake-google.ts';

const A: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };
const CB = new URL('http://localhost/callback?code=test-code&state=s');
/** Every token here is good but for one thing, so the reason must name that thing. */
const refused = (why: string) => (e: unknown) =>
  e instanceof LoginRefused && e.message.includes(why) && !e.message.includes(SECRET);

test('a wrong state is refused before any request', async () => {
  const { login, posts } = fakeGoogle(idToken({ nonce: 'n' }));
  const cb = new URL('http://localhost/callback?code=test-code&state=other');
  await assert.rejects(() => login.finish(cb, A), /state/);
  assert.equal(posts.length, 0);
});

test('a wrong nonce is refused', async () => {
  const { login } = fakeGoogle(idToken({ nonce: 'other' }));
  await assert.rejects(() => login.finish(CB, A), refused('nonce does not match'));
});

test('a missing nonce is refused', async () => {
  const { login } = fakeGoogle(idToken({ nonce: undefined }));
  await assert.rejects(() => login.finish(CB, A), refused('has no nonce'));
});

test('a missing subject is refused', async () => {
  const { login } = fakeGoogle(idToken({ sub: undefined, nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), refused('no subject'));
});

test('an empty subject is refused', async () => {
  const { login } = fakeGoogle(idToken({ sub: '', nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), /subject/);
});
