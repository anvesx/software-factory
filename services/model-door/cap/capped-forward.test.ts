/** The cap passes call identity into accounting and settles exact tokens without an HTTP server. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { Spending } from '#contracts/ports/guards/spending.ts';
import type { GoogleDoor, ModelRequest } from '../vertex/vertex-forward.ts';
import { cappedForward } from './capped-forward.ts';
import { memorySpending } from './spending-rig.ts';

const used = { usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 10 } };

function request(callId: string): ModelRequest {
  return {
    model: 'gemini-3.5-flash',
    action: 'generateContent',
    callId,
    query: '',
    body: new TextEncoder().encode('{}'),
    signal: new AbortController().signal,
  };
}

function google(spending: Spending, send: NonNullable<GoogleDoor['fetch']>): GoogleDoor {
  return {
    project: 'project',
    location: 'global',
    spending,
    token: async () => 'token',
    fetch: send,
  };
}

test('a call id reaches spending, not Google, and exact tokens settle', async () => {
  const callId = randomUUID();
  const record = memorySpending();
  const urls: string[] = [];
  const send = async (url: string | URL | Request) => {
    urls.push(String(url));
    return Response.json(used);
  };
  const answer = await cappedForward(request(callId), google(record, send), () => undefined);
  await answer.text();
  assert.equal(record.calls[0]?.callId, callId);
  assert.equal(record.calls[0]?.inputTokens, 100);
  assert.equal(record.calls[0]?.outputTokens, 10);
  assert.doesNotMatch(urls[0] ?? '', new RegExp(callId));
});

test('a failed reserve returns 503 before token or Google work', async () => {
  let sent = 0;
  const record = memorySpending();
  const spending = {
    ...record,
    reserve: async () => Promise.reject(new Error('foreign key')),
  };
  const send = async () => {
    sent += 1;
    return Response.json(used);
  };
  const answer = await cappedForward(
    request(randomUUID()),
    google(spending, send),
    () => undefined,
  );
  assert.equal(answer.status, 503);
  assert.equal(sent, 0);
});

test('a free response settles money and tokens to zero', async () => {
  const record = memorySpending();
  const send = async () => new Response('no', { status: 500 });
  const answer = await cappedForward(request(randomUUID()), google(record, send), () => undefined);
  await answer.text();
  assert.equal(record.calls[0]?.real, 0);
  assert.equal(record.calls[0]?.inputTokens, 0);
  assert.equal(record.calls[0]?.outputTokens, 0);
});
