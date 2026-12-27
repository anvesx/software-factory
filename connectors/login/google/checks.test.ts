/** Google login: refusals for audience, issuer, expiry, email, signature, key. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { fakeGoogle, idToken, NOW, SECRET, strangerKey } from './fake-google.ts';

const A: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };
const CB = new URL('http://localhost/callback?code=test-code&state=s');
/** Every token here is good but for one thing, so the reason must name that thing. */
const refused = (why: string) => (e: unknown) =>
  e instanceof LoginRefused && e.message.includes(why) && !e.message.includes(SECRET);

test('a wrong audience is refused', async () => {
  const { login } = fakeGoogle(idToken({ aud: 'other-client', nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), refused('wrong audience'));
});

test('a wrong issuer is refused', async () => {
  const { login } = fakeGoogle(idToken({ iss: 'https://evil.example', nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), refused('wrong issuer'));
});

test('an expired token is refused', async () => {
  const { login } = fakeGoogle(idToken({ exp: NOW.getTime() / 1000, nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), refused('has expired'));
});

test('an unverified email is refused', async () => {
  const { login } = fakeGoogle(idToken({ email_verified: false, nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), refused('not verified'));
});

test('a wrong signature is refused', async () => {
  const { login } = fakeGoogle(idToken({ nonce: 'n' }, {}, strangerKey));
  await assert.rejects(() => login.finish(CB, A), refused('wrong signature'));
});

test('an unpublished key is refused', async () => {
  const { login } = fakeGoogle(idToken({ nonce: 'n' }, { kid: 'key-9' }));
  await assert.rejects(() => login.finish(CB, A), refused('does not publish'));
});

test('a wrong domain is refused', async () => {
  const { login } = fakeGoogle(idToken({ hd: 'other.example', nonce: 'n' }));
  await assert.rejects(() => login.finish(CB, A), refused('allowed domain'));
});

test('the algorithm none is refused', async () => {
  const none = `${idToken({ nonce: 'n' }, { alg: 'none' }).split('.').slice(0, 2).join('.')}.`;
  const { login } = fakeGoogle(none);
  await assert.rejects(() => login.finish(CB, A), refused('another algorithm'));
});

test('a token that is not a token is refused', async () => {
  const { login } = fakeGoogle('nonsense');
  await assert.rejects(() => login.finish(CB, A), refused('could not be read'));
});
