/** Proves a role counts as it is now in the store, not as it was at sign-in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ApiRoute } from '#contracts/api/http.ts';
import { start } from '../test-rig/test-server.ts';

const route = (path: string, needs: ApiRoute['needs']): ApiRoute => ({
  method: 'GET',
  path,
  needs,
  handle: async () => 'ok',
});
const routes = [route('/api/runs', 'view'), route('/api/people', 'manage-users')];

test('a role change and a switch-off count on the very next request', async (t) => {
  const { send, signIn, rows } = await start(t, routes);
  const { cookie } = await signIn('root@x.test');
  const status = async (url: string) => (await send('GET', url, { cookie })).status;
  assert.equal(await status('/api/people'), 200);
  const root = rows.find((user) => user.email === 'root@x.test');
  assert.ok(root);
  root.role = 'viewer';
  assert.equal(await status('/api/people'), 403);
  assert.equal(await status('/api/runs'), 200);
  root.active = false;
  assert.equal(await status('/api/runs'), 401);
});

test('a switched-off person gets no session', async (t) => {
  const { signIn, rows } = await start(t);
  for (const user of rows) user.active = false;
  const { back, cookie } = await signIn();
  assert.equal(back.headers.location, '/signin?denied=disabled');
  assert.equal(cookie, '');
});

test('a person without a role waits, and is in as soon as an admin gives one', async (t) => {
  const { send, post, signIn, rows } = await start(t, routes);
  const { back, cookie } = await signIn('new@x.test');
  assert.equal(back.headers.location, '/');
  const session = async () => JSON.parse((await send('GET', '/api/session', { cookie })).text);
  const runs = async () => (await send('GET', '/api/runs', { cookie })).status;
  assert.deepEqual(await session(), {
    me: null,
    waiting: 'new@x.test',
    allowed: [],
    signInAs: ['ann@x.test'],
  });
  assert.equal(await runs(), 403);
  Object.assign(rows.at(-1) ?? {}, { role: 'viewer' });
  assert.equal(await runs(), 200);
  assert.equal((await session()).me.role, 'viewer');
  assert.equal((await post('/auth/end', cookie)).status, 200);
  assert.equal(await runs(), 401);
});
