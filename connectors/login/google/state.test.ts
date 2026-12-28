/** Google login: refusals for state, nonce, subject. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CALLBACK as CB, fakeGoogle, idToken } from './fake-google.ts';
import { A, refused } from './refusal-rig.ts';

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
