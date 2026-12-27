/** What the server sends when a route has something to say, and when it has not. */
import assert from 'node:assert/strict';
import type { ServerResponse } from 'node:http';
import test from 'node:test';
import { sendJson } from './errors.ts';

function sent(value: unknown): string {
  let body = '';
  const res = {
    writeHead: () => ({
      end: (text?: string) => {
        body = text ?? '';
      },
    }),
  } as unknown as ServerResponse;
  sendJson(res, 200, value);
  return body;
}

test('a route with nothing to say still answers in JSON, so the page knows it worked', () => {
  assert.equal(sent(undefined), '{"ok":true}');
});

test('everything else is sent as it is, also null and an empty list', () => {
  assert.equal(sent(null), 'null');
  assert.equal(sent([]), '[]');
  assert.equal(sent({ id: 'r1' }), '{"id":"r1"}');
});
