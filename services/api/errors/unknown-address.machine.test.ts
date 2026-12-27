/** An address under /auth/ that does not exist must be answered, not left waiting. So must any other unknown address. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../test-rig/test-server.ts';

test('an unknown sign-in address gives 404', { timeout: 10_000 }, async (t) => {
  const { send } = await start(t);
  assert.equal((await send('GET', '/auth/nothing-here')).status, 404);
});

test('what is neither a page nor a route gives 404', { timeout: 10_000 }, async (t) => {
  const { send } = await start(t);
  assert.equal((await send('OPTIONS', '*')).status, 404);
  assert.equal((await send('POST', '/index.html')).status, 404);
});
