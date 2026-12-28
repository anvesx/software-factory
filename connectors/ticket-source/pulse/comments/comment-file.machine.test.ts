/** Proves a comment can carry a file, and that the storage never gets the Pulse token. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { ANA, card, TOKEN } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';
import { PulseFailed, pulseTickets } from '../pulse-tickets.ts';

const STORAGE = 'https://storage.example/plan?signature=SIGNED';
const UPLOAD = '/api/tasks/card-A-1/comments/attachments/upload';
const FILE = { name: 'A-1-plan.md', text: '# Plan\n\nWrite “wave” ✓\n' };

/** Pulse gives an address in its storage. The rest goes to the local stand-in for Pulse. */
async function withStorage(t: TestContext, status = 200, address = STORAGE) {
  const { url, writes } = await connect(t, [card('A-1')]);
  const asked: Request[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    if (request.url.startsWith(url) && !request.url.endsWith(UPLOAD)) {
      return globalThis.fetch(input, init);
    }
    asked.push(request.clone());
    if (request.method === 'PUT' && status === 0) throw new Error(STORAGE);
    if (request.method === 'PUT') return new Response(`denied ${STORAGE}`, { status });
    return Response.json({ url: address, key: 'files/plan-1' });
  };
  const source = pulseTickets({
    ...{ url, fetch, token: TOKEN, projectId: 'project-1', now: () => 0 },
    people: { [ANA]: 'ana@factory.local' },
  });
  return { source, asked, writes };
}

test('asks for an address, stores the file there and names it in the comment', async (t) => {
  const { source, asked, writes } = await withStorage(t);
  await source.comment('A-1', 'factory', 'The plan is ready.', FILE);
  const [ask, put] = asked;
  assert.ok(ask && put && asked.length === 2);
  assert.equal(ask.headers.get('authorization'), `Bearer ${TOKEN}`);
  assert.deepEqual(await ask.json(), {
    fileName: 'A-1-plan.md',
    mimeType: 'text/markdown',
    fileSize: Buffer.byteLength(FILE.text),
  });
  assert.deepEqual([put.method, put.url], ['PUT', STORAGE]);
  assert.equal(put.headers.get('content-type'), 'text/markdown');
  assert.equal(await put.text(), FILE.text);
  const [sent, ...more] = writes();
  assert.deepEqual([sent?.route, more], ['POST /api/tasks/card-A-1/comments', []]);
  assert.deepEqual(sent?.body, {
    body: 'factory: The plan is ready.',
    attachments: [{ key: 'files/plan-1', fileName: 'A-1-plan.md' }],
  });
});

test('the storage never gets the Pulse token', async (t) => {
  const { source, asked } = await withStorage(t);
  await source.comment('A-1', 'factory', 'Ready', FILE);
  const [, put] = asked;
  assert.equal(put?.method, 'PUT');
  assert.doesNotMatch(JSON.stringify([...put.headers]), new RegExp(TOKEN));
});

for (const [status, says] of Object.entries({ 403: /403/, 0: /no answer/ }))
  test(`an upload that ends in ${status} writes no comment and tells no secret`, async (t) => {
    const { source, writes } = await withStorage(t, Number(status));
    await assert.rejects(source.comment('A-1', 'factory', 'Ready', FILE), (error) => {
      assert.ok(error instanceof PulseFailed);
      assert.match(error.message, says);
      assert.doesNotMatch(error.message, /SIGNED|storage\.example|pulse_pat/);
      return true;
    });
    assert.deepEqual(writes(), []);
  });

test('an address that is not https is not used', async (t) => {
  const { source, asked, writes } = await withStorage(t, 200, 'http://storage.example/plan');
  await assert.rejects(source.comment('A-1', 'factory', 'Ready', FILE), PulseFailed);
  assert.deepEqual([asked.length, writes()], [1, []]);
});
