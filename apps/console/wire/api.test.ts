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
