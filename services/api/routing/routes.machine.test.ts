import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ApiRoute } from '#contracts/api/http.ts';
import { Redirect } from '#contracts/api/http.ts';
import { start } from '../test-rig/test-server.ts';

const route = (method: 'GET' | 'POST', path: string, handle: ApiRoute['handle']): ApiRoute => ({
  method,
  path,
  needs: method === 'GET' ? 'view' : 'start',
  handle,
});

test('without a session every route gives 401, and a viewer may not start a run', async (t) => {
  let ran = 0;
  const handle = async () => ++ran;
  const { send, post, signIn } = await start(t, [
    route('GET', '/api/runs', handle),
    route('POST', '/api/runs', handle),
  ]);
  assert.equal((await send('GET', '/api/runs')).status, 401);
  assert.equal((await post('/api/runs')).status, 401);
  const viewer = await signIn('vic@x.test');
  assert.equal((await post('/api/runs', viewer.cookie)).status, 403);
  assert.equal(ran, 0);
});

test('a route gets who asked, the path values and the body', async (t) => {
  const { post, signIn } = await start(t, [route('POST', '/api/runs/:id', async (r) => r)]);
  const { cookie } = await signIn();
  const reply = await post('/api/runs/a%20b?code=c%26d&x=1', cookie, '{"text":"hi"}');
  assert.deepEqual(JSON.parse(reply.text), {
    me: { id: 'id-ann', email: 'ann@x.test', name: 'Ann', role: 'requester' },
    params: { id: 'a b' },
    query: { code: 'c&d', x: '1' },
    body: { text: 'hi' },
  });
});

test('a route can send the browser elsewhere', async (t) => {
  const { send, signIn } = await start(t, [
    route('GET', '/api/go', async () => new Redirect('https://github.com/apps/x')),
  ]);
  const { cookie } = await signIn();
  const reply = await send('GET', '/api/go', { cookie });
  assert.equal(reply.status, 303);
  assert.equal(reply.headers.location, 'https://github.com/apps/x');
});

test('a POST from another origin or from a form is refused', async (t) => {
  let ran = 0;
  const { post, signIn } = await start(t, [route('POST', '/api/runs', async () => ++ran)]);
  const { cookie } = await signIn();
  const form = { 'content-type': 'application/x-www-form-urlencoded' };
  for (const url of ['/api/runs', '/auth/end']) {
    assert.equal((await post(url, cookie, '{}', { origin: 'http://evil.test' })).status, 403);
    assert.equal((await post(url, cookie, 'a=1', form)).status, 403);
  }
  assert.equal(ran, 0);
  assert.equal((await post('/api/runs', cookie)).status, 200);
});

test('a body over 64 KB is 413 and a body that is not an object is 400', async (t) => {
  const { post, signIn } = await start(t, [route('POST', '/api/runs', async () => 1)]);
  const { cookie } = await signIn();
  const sized = (bytes: number) => `{"text":"${'x'.repeat(bytes - 11)}"}`;
  assert.equal((await post('/api/runs', cookie, sized(65536))).status, 200);
  assert.equal((await post('/api/runs', cookie, sized(65537))).status, 413);
  for (const body of ['', 'nope', '[]', 'null', '3']) {
    assert.equal((await post('/api/runs', cookie, body)).status, 400, body);
  }
});
