/** What the server sends when a route has something to say, and when it has not. */
import assert from 'node:assert/strict';
import type { ServerResponse } from 'node:http';
import test from 'node:test';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import { sendError, sendJson } from './errors.ts';

test('a route with nothing to say still answers in JSON, so the page knows it worked', () => {
  assert.equal(sent(undefined).body, '{"ok":true}');
});

test('everything else is sent as it is, also null and an empty list', () => {
  assert.equal(sent(null).body, 'null');
  assert.equal(sent([]).body, '[]');
  assert.equal(sent({ id: 'r1' }).body, '{"id":"r1"}');
});

test('a repo the person has not connected is not found, whoever else has it', () => {
  const { status, body } = answer((res) => sendError(res, new RepoNotConnected(), false));
  assert.equal(status, 404);
  assert.match(JSON.parse(body).error, /not one of your connected/);
});

function sent(value: unknown) {
  return answer((res) => sendJson(res, 200, value));
}

function answer(send: (res: ServerResponse) => void) {
  const got = { status: 0, body: '' };
  const end = (text?: string) => {
    got.body = text ?? '';
  };
  const writeHead = (status: number) => {
    got.status = status;
    return { end };
  };
  send({ writeHead } as unknown as ServerResponse);
  return got;
}
