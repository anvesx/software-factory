/** Proves a bad card and a failing Pulse reach the user as clear refusals. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadCard, PulseFailed } from '#connectors/ticket-source/pulse/pulse-tickets.ts';
import { start } from '../test-rig/test-server.ts';

const getRoute = (path: string, error: Error) => ({
  method: 'GET' as const,
  path,
  needs: 'view' as const,
  handle: async () => {
    throw error;
  },
});

test('a bad card is 422 and a failing Pulse is 502, each with its reason', async (t) => {
  t.mock.method(console, 'error', () => {
    // The expected Pulse failure should not make the test output noisy.
  });
  const { send, signIn } = await start(t, [
    getRoute('/api/card', new BadCard('A-1 Fix', '"Blocked by" is missing')),
    getRoute('/api/pulse', new PulseFailed(401, '/api/tasks', 'Invalid token ***')),
  ]);
  const { cookie } = await signIn();
  const card = await send('GET', '/api/card', { cookie });
  assert.equal(card.status, 422);
  assert.match(card.text, /A-1 Fix.*Blocked by.*is missing/);
  const pulse = await send('GET', '/api/pulse', { cookie });
  assert.equal(pulse.status, 502);
  assert.match(pulse.text, /Pulse failed on \/api\/tasks: 401.*\*\*\*/);
});
