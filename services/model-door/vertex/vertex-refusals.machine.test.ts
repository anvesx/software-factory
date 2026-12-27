/** What the door's Google side refuses, and how it fails when Google or gcloud does. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { memorySpending } from '../cap/spending-rig.ts';
import { startModelDoor } from '../model-door.ts';

const MODEL = '/gemini/v1beta/models/gemini-3.5-flash:generateContent';

async function open(t: TestContext, options: { off?: boolean; fails?: 'token' | 'fetch' } = {}) {
  const calls: string[] = [];
  const google = {
    project: 'p1',
    location: 'global',
    spending: memorySpending(),
    token: async () => {
      if (options.fails === 'token') throw new Error('Run gcloud auth login, then try again.');
      return 'real-token';
    },
    fetch: async (url: string | URL | Request) => {
      calls.push(String(url));
      if (options.fails === 'fetch') throw new Error('no route, token real-token');
      return Response.json({});
    },
  };
  const door = await startModelDoor({
    ...{ allowedHosts: [], port: 0, log: () => {} },
    ...(options.off ? {} : { google }),
  });
  t.after(() => door.close());
  const send = (path: string, init: RequestInit = {}) =>
    fetch(`http://127.0.0.1:${door.port}${path}`, { method: 'POST', body: '{}', ...init });
  return { calls, send };
}

const refused = [
  '/gemini/v1beta/models/m_1:generateContent',
  '/gemini/v1beta/models/gemini-3.5-flash%2F..%2Fx:generateContent',
  '/gemini/v1beta/models/..:generateContent',
  '/gemini/v1beta/models/gemini-3.5-flash:countTokens',
  '/gemini/v1beta/models/gemini-3.5-flash:generateContent/more',
  '/gemini/v1/models/gemini-3.5-flash:generateContent',
  '/other',
];
for (const path of refused) {
  test(`${path} is refused`, async (t) => {
    const { calls, send } = await open(t);
    assert.equal((await send(path)).status, 403);
    assert.deepEqual(calls, []);
  });
}

test('only POST passes, and nothing passes without Google settings', async (t) => {
  const { calls, send } = await open(t);
  assert.equal((await send(MODEL, { method: 'GET', body: null })).status, 403);
  assert.deepEqual(calls, []);
  const closed = await open(t, { off: true });
  assert.equal((await closed.send(MODEL)).status, 403);
});

test('a body over 20 MB is refused and never sent on', async (t) => {
  const { calls, send } = await open(t);
  const size = 20 * 1024 * 1024;
  assert.equal((await send(MODEL, { body: 'x'.repeat(size) })).status, 200);
  assert.equal((await send(MODEL, { body: 'x'.repeat(size + 1) })).status, 413);
  assert.equal(calls.length, 1);
});

test('a missing Google sign-in says what to do', async (t) => {
  const { send } = await open(t, { fails: 'token' });
  const answer = await send(MODEL);
  assert.equal(answer.status, 502);
  assert.match(await answer.text(), /Run gcloud auth login/);
});

test('an unreachable Google gives 502 without the token', async (t) => {
  const { send } = await open(t, { fails: 'fetch' });
  const answer = await send(MODEL);
  assert.equal(answer.status, 502);
  assert.doesNotMatch(await answer.text(), /real-token/);
});
