/** Signing in while already signed in: the browser swaps its session, other browsers keep theirs. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../test-rig/test-server.ts';

test('signing in again ends the session this browser had, and no other', async (t) => {
  const { send, signIn } = await start(t);
  const personOf = async (cookie: string) =>
    JSON.parse((await send('GET', '/api/session', { cookie })).text).me?.email;
  const laptop = await signIn();
  const phone = await signIn();
  const again = await send('GET', '/auth/start?as=ann@x.test');
  const tryCookie = String(again.headers['set-cookie']).split(';')[0];
  const back = await send('GET', String(again.headers.location), {
    cookie: `${tryCookie}; ${laptop.cookie}`,
  });
  assert.equal(back.status, 302);
  assert.equal(await personOf(laptop.cookie), undefined);
  assert.equal(await personOf(phone.cookie), 'ann@x.test');
});
