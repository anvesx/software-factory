/** Over https the cookies are bound to this host and the browser is told to stay on https. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../test-rig/test-server.ts';

test('over https both cookies carry __Host- and Secure, and still sign the person in', async (t) => {
  const { send, post, signIn } = await start(t, [], 'https://os.test');
  const { back, cookie } = await signIn();
  const set = back.headers['set-cookie'] ?? [];
  assert.equal(set.length, 2);
  for (const one of set) assert.match(one, /^__Host-factory_\w+=.*; Path=\/; Secure/);
  assert.match(String(back.headers['strict-transport-security']), /^max-age=31536000$/);
  const session = async (sent: string) =>
    JSON.parse((await send('GET', '/api/session', { cookie: sent })).text).me?.email;
  assert.equal(await session(cookie), 'ann@x.test');
  assert.equal(await session(cookie.replace('__Host-', '')), undefined);
  assert.equal((await post('/auth/end', cookie)).status, 200);
  assert.equal(await session(cookie), undefined);
});

test('over http the names stay plain and nothing asks for https', async (t) => {
  const { signIn } = await start(t);
  const { back, cookie } = await signIn();
  assert.match(cookie, /^factory_session=/);
  assert.doesNotMatch(String(back.headers['set-cookie']), /Secure|__Host-/);
  assert.equal(back.headers['strict-transport-security'], undefined);
});
