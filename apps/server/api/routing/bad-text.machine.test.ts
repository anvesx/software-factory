/** Text that Postgres cannot keep is refused at the door, for every route and every place it can be. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ApiRoute } from '#contracts/api/http.ts';
import { start } from '../test-rig/test-server.ts';

const reached: string[] = [];
const route = (method: 'GET' | 'POST'): ApiRoute => ({
  method,
  path: '/api/things/:id',
  needs: 'view',
  handle: async ({ params }) => reached.push(params.id ?? ''),
});

test('a NUL or half a character in the path, the query or the body gives 400', async (t) => {
  const { send, post, signIn } = await start(t, [route('GET'), route('POST')]);
  const { cookie } = await signIn();
  const get = async (url: string) => (await send('GET', url, { cookie })).status;
  const body = async (text: string) => (await post('/api/things/a', cookie, text)).status;

  assert.equal(await get('/api/things/%00'), 400);
  assert.equal(await get('/api/things/a%00b'), 400);
  assert.equal(await get('/api/things/a?q=%00'), 400);
  assert.equal(await get('/api/things/a?%00=b'), 400);
  assert.equal(await body('{"title":"\\u0000"}'), 400);
  assert.equal(await body('{"deep":[{"text":"\\ud800"}]}'), 400);
  assert.equal(await body('{"\\u0000":1}'), 400);
  assert.deepEqual(reached, []);

  assert.equal(await get('/api/things/%F0%9F%98%80?q=caf%C3%A9'), 200);
  assert.equal(await body('{"text":"line\\none \\ud83d\\ude00","no":null}'), 200);
});
