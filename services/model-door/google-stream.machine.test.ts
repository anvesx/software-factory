/** The door against a real HTTP server in Google's place: packed answers, hang-ups, bad addresses. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { connect } from 'node:net';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { open } from './stream-rig.ts';

test('the call is sent as JSON, and a packed answer arrives readable', async (t) => {
  let sentAs: string | undefined;
  const { post } = await open(t, (request, response) => {
    sentAs = request.headers['content-type'];
    response.setHeader('content-type', 'application/json');
    response.setHeader('content-encoding', 'gzip');
    response.setHeader('x-inside', 'google');
    response.end(gzipSync('{"long":"answer"}'));
  });
  const answer = await post();
  assert.deepEqual(await answer.json(), { long: 'answer' });
  assert.equal(sentAs, 'application/json');
  assert.equal(answer.headers.get('content-type'), 'application/json');
  assert.equal(answer.headers.get('x-inside'), null);
});

test('a worker that hangs up stops the call to Google', { timeout: 5_000 }, async (t) => {
  for (const startsAnswer of [true, false]) {
    const arrived = Promise.withResolvers<void>();
    const stopped = Promise.withResolvers<void>();
    const { post } = await open(t, (_request, response) => {
      response.once('close', () => stopped.resolve());
      if (startsAnswer) response.write('first part');
      arrived.resolve();
    });
    const worker = new AbortController();
    const answer = post(worker.signal).then((r) => r.text());
    await arrived.promise;
    worker.abort();
    await assert.rejects(answer);
    await stopped.promise;
  }
});

test('an answer that breaks off is not passed on as a whole one', { timeout: 5_000 }, async (t) => {
  const { post } = await open(t, (_request, response) => {
    response.write('half an ans', () => setTimeout(() => response.destroy(), 50));
  });
  await assert.rejects(post().then((r) => r.text()));
});

test('an address that makes no sense is refused and the door stays open', async (t) => {
  const { post, port } = await open(t, (_request, response) => response.end('fine'));
  for (const address of ['//', 'http://[', '/gemini/%']) {
    const socket = connect(port, '127.0.0.1');
    socket.write(`POST ${address} HTTP/1.1\r\nHost: x\r\nContent-Length: 0\r\n\r\n`);
    const [reply] = await once(socket, 'data');
    assert.match(String(reply), /^HTTP\/1.1 40[03]/);
    socket.destroy();
  }
  assert.equal(await (await post()).text(), 'fine');
});
