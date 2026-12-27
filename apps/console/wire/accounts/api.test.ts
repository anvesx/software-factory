import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeApi, Refusal } from './api.ts';

const answering = (status: number, body: string) => {
  const calls: { url: string; init?: RequestInit | undefined }[] = [];
  const fetch = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return new Response(body, { status });
  };
  return { api: makeApi(fetch), calls };
};

test('a post sends the typed value as JSON and gives back the answer', async () => {
  const { api, calls } = answering(200, '{"ok":true}');
  assert.deepEqual(await api.post('/api/runs/r1/approve-plan', { value: 'hash' }), { ok: true });
  assert.equal(calls[0]?.init?.method, 'POST');
  assert.equal(calls[0]?.init?.body, '{"value":"hash"}');
});

test('a refusal carries the words the server used', async () => {
  const { api } = answering(409, '{"error":"The plan changed."}');
  await assert.rejects(
    api.post('/x'),
    (e: unknown) => e instanceof Refusal && e.status === 409 && e.message === 'The plan changed.',
  );
});

test('an answer that is not JSON is a refusal, even with status 200', async () => {
  const { api } = answering(200, '<html>');
  await assert.rejects(api.get('/x'), /The server answered 200/);
});

test('no network is a refusal the page can show', async () => {
  const api = makeApi(async () => Promise.reject(new TypeError('failed')));
  await assert.rejects(api.get('/x'), (e: unknown) => e instanceof Refusal && e.status === 0);
});

/** A server that takes the request and then goes quiet, before or in the middle of its answer. */
const quiet = (inBody: boolean) => async (_url: string, init?: RequestInit) => {
  const cut = new Promise<never>((_done, fail) => {
    init?.signal?.addEventListener('abort', () => fail(init.signal?.reason));
  });
  if (!inBody) return cut;
  return new Response(new ReadableStream({ pull: () => cut }), { status: 200 });
};

test('a server that goes quiet is given up on, before or during its answer', {
  timeout: 900,
}, async (t) => {
  const awake = setTimeout(() => undefined, 1000);
  t.after(() => clearTimeout(awake));
  for (const inBody of [false, true]) {
    const { get } = makeApi(quiet(inBody), 20);
    await assert.rejects(
      get('/x'),
      (e: unknown) => e instanceof Refusal && e.status === 0 && /did not answer/.test(e.message),
    );
  }
});
