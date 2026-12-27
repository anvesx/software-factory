/** The door's Google side: which calls pass, what is swapped, and what comes back. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { memorySpending } from '../cap/spending-rig.ts';
import { startModelDoor } from '../model-door.ts';

const MODEL = '/gemini/v1beta/models/gemini-3.5-flash:generateContent';
type Sent = { url: string; headers: Headers; body: string };

async function open(t: TestContext, answers: (() => Response)[], location = 'global') {
  const sent: Sent[] = [];
  const tokens: (boolean | undefined)[] = [];
  const lines: unknown[] = [];
  const google = {
    project: 'p1',
    location,
    spending: memorySpending(),
    token: async (fresh?: boolean) => `token-${tokens.push(fresh)}`,
    fetch: async (url: string | URL | Request, init?: RequestInit) => {
      const body = await new Response(init?.body).text();
      sent.push({ url: String(url), headers: new Headers(init?.headers), body });
      return answers.shift()?.() ?? Response.json({ ok: true });
    },
  };
  const door = await startModelDoor({
    ...{ allowedHosts: [], port: 0, google },
    log: (line) => lines.push(line),
  });
  t.after(() => door.close());
  const post = (path: string, init: RequestInit = {}) =>
    fetch(`http://127.0.0.1:${door.port}${path}`, { method: 'POST', body: '{"a":1}', ...init });
  return { sent, tokens, lines, post };
}

test('a model call goes to the project with the real token and none of the worker keys', async (t) => {
  const { sent, post, lines } = await open(t, []);
  const headers = { 'x-goog-api-key': 'dummy-key', authorization: 'Bearer worker' };
  const answer = await post(`${MODEL}?key=dummy-key`, { headers });
  assert.deepEqual(await answer.json(), { ok: true });
  const base = 'https://aiplatform.googleapis.com/v1/projects/p1/locations/global';
  const [call] = sent;
  assert.equal(call?.url, `${base}/publishers/google/models/gemini-3.5-flash:generateContent`);
  assert.equal(call?.headers.get('authorization'), 'Bearer token-1');
  assert.equal(call?.headers.get('x-goog-api-key'), null);
  assert.equal(call?.body, '{"a":1}');
  assert.deepEqual(lines, [{ host: 'aiplatform.googleapis.com', port: 443, allowed: true }]);
});

test('a region has its own host, and streaming keeps its alt=sse', async (t) => {
  const { sent, post } = await open(t, [], 'us-east1');
  await post('/gemini/v1beta/models/gemini-3.5-flash:streamGenerateContent?alt=sse&key=dummy-key');
  const url = new URL(sent[0]?.url ?? '');
  assert.equal(url.host, 'us-east1-aiplatform.googleapis.com');
  assert.match(url.pathname, /\/locations\/us-east1\/.*\/gemini-3.5-flash:streamGenerateContent$/);
  assert.equal(url.search, '?alt=sse');
});

test('the first part of a stream arrives before the last is sent', async (t) => {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const { post } = await open(t, [() => new Response(readable)]);
  const writer = writable.getWriter();
  void writer.write(new TextEncoder().encode('first'));
  const reader = (await post(MODEL)).body?.getReader();
  assert.equal(new TextDecoder().decode((await reader?.read())?.value), 'first');
  await writer.close();
  assert.equal((await reader?.read())?.done, true);
});

test('a refused token is replaced once, and only once', async (t) => {
  const no = () => new Response('no', { status: 401 });
  const { tokens, sent, post } = await open(t, [no, () => Response.json({}), no, no]);
  assert.equal((await post(MODEL)).status, 200);
  assert.deepEqual(tokens.map(Boolean), [false, true]);
  assert.deepEqual(
    sent.map((call) => call.body),
    ['{"a":1}', '{"a":1}'],
  );
  assert.equal((await post(MODEL)).status, 401);
  assert.equal(sent.length, 4);
});
