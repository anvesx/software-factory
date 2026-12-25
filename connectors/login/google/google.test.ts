import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LoginRefused } from '#contracts/ports/login.ts';
import { CALLBACK, fakeGoogle, idToken, NOW, SECRET, strangerKey } from './fake-google.ts';

const refused = (reason: RegExp) => (error: unknown) => {
  assert.ok(error instanceof LoginRefused, String(error));
  assert.match(error.message, reason);
  assert.ok(!error.message.includes(SECRET) && !error.message.includes('test-code'));
  return true;
};

test('a good token gives the email and name', async () => {
  const { login, posts } = fakeGoogle(idToken());
  assert.deepEqual(await login.finish(CALLBACK), {
    email: 'ada@example.com',
    name: 'Ada Lovelace',
  });
  assert.deepEqual(Object.fromEntries(posts[0] ?? []), {
    code: 'test-code',
    client_id: 'test-client',
    client_secret: SECRET,
    redirect_uri: 'http://localhost/callback',
    grant_type: 'authorization_code',
  });
  assert.deepEqual(login.knownPeople, []);
});

const unsigned = `${idToken({}, { alg: 'none' }).split('.').slice(0, 2).join('.')}.`;
const badTokens: [string, string, RegExp][] = [
  ['a wrong audience', idToken({ aud: 'other-client' }), /audience/],
  ['a wrong issuer', idToken({ iss: 'https://evil.example' }), /issuer/],
  ['an expired token', idToken({ exp: NOW.getTime() / 1000 }), /expired/],
  ['an unverified email', idToken({ email_verified: false }), /verified/],
  ['a wrong domain', idToken({ hd: 'other.example' }), /domain/],
  ['a wrong signature', idToken({}, {}, strangerKey), /signature/],
  ['the algorithm none', unsigned, /algorithm/],
  ['an unpublished key id', idToken({}, { kid: 'key-9' }), /key/],
  ['a token that is not a token', 'nonsense', /could not be read/],
];
for (const [what, token, reason] of badTokens) {
  test(`${what} is refused`, async () => {
    await assert.rejects(fakeGoogle(token).login.finish(CALLBACK), refused(reason));
  });
}

test('a callback with error=access_denied is refused', async () => {
  const callback = new URL('http://localhost/callback?error=access_denied&state=s');
  const { login, posts } = fakeGoogle(idToken());
  await assert.rejects(login.finish(callback), refused(/Google reported an error/));
  assert.equal(posts.length, 0);
});

test('a token answer of 400 is refused and the reason holds no secret', async () => {
  await assert.rejects(fakeGoogle('', 400).login.finish(CALLBACK), refused(/400/));
});

test('startUrl escapes the state and the hint', () => {
  const address = fakeGoogle('').login.startUrl('a&b=c #d', 'ada+x@example.com&hd=evil');
  assert.ok(address.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'));
  assert.deepEqual(Object.fromEntries(new URL(address).searchParams), {
    client_id: 'test-client',
    redirect_uri: 'http://localhost/callback',
    response_type: 'code',
    scope: 'openid email profile',
    state: 'a&b=c #d',
    login_hint: 'ada+x@example.com&hd=evil',
    hd: 'example.com',
  });
});
