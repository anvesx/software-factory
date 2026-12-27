import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NotFound } from '#contracts/api/http.ts';
import { StaleRun } from '#contracts/ports/work/run-store.ts';
import { start } from '../test-rig/test-server.ts';

const getRoute = (path: string, handle: () => Promise<never>) =>
  ({ method: 'GET', path, needs: 'view', handle }) as const;

test('errors from a route become the right status, and an unknown one shows no detail', async (t) => {
  const stderr = t.mock.method(console, 'error', () => {
    // The test checks the call without printing the expected error.
  });
  const fail = (error: Error) => async () => {
    throw error;
  };
  const { send, signIn } = await start(t, [
    getRoute('/api/stale', fail(new StaleRun('r1', 2))),
    getRoute('/api/gone', fail(new NotFound('No such run'))),
    getRoute('/api/boom', fail(new Error('password=hunter2'))),
  ]);
  const { cookie } = await signIn();
  const get = (url: string) => send('GET', url, { cookie });
  assert.equal((await get('/api/stale')).status, 409);
  assert.deepEqual(JSON.parse((await get('/api/gone')).text), { error: 'No such run' });
  const boom = await get('/api/boom');
  assert.equal(boom.status, 500);
  assert.deepEqual(JSON.parse(boom.text), { error: 'Something went wrong' });
  assert.match(String(stderr.mock.calls[0]?.arguments[0]), /hunter2/);
});

test('an address opened in the browser answers with a page and a way back', async (t) => {
  const refuse = async () => {
    throw new NotFound('No such run');
  };
  const { send, signIn } = await start(t, [getRoute('/api/gone', refuse)]);
  const { cookie } = await signIn();
  const accept = 'text/html,application/xhtml+xml,*/*;q=0.8';
  const reply = await send('GET', '/api/gone', { cookie, accept });
  assert.equal(reply.status, 404);
  assert.match(reply.headers['content-type'] ?? '', /^text\/html/);
  assert.match(reply.text, /No such run.*Back to the factory/s);

  const called = await send('GET', '/api/gone', { cookie, accept: '*/*' });
  assert.deepEqual(JSON.parse(called.text), { error: 'No such run' });
});
