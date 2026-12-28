/** Proves the guards around one request: no redirect, a time limit, no half token, fresh reads. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, TOKEN } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

test('a redirected write is refused, not followed into a success', async (t) => {
  const { source, state } = await connect(t, [card('A-1')]);
  const headers = { location: '/elsewhere' };
  state.broken = { status: 302, body: '', headers, only: 'PATCH' };
  await assert.rejects(source.close('A-1'), /302/);
});

test('a request is given up after 15 seconds', { timeout: 5_000 }, async (t) => {
  const { source, state } = await connect(t, [card('A-1')]);
  const real = AbortSignal.timeout.bind(AbortSignal);
  const waits = t.mock.method(AbortSignal, 'timeout', () => real(50));
  state.broken = { status: 200, body: '', hang: true };
  await assert.rejects(source.list(), /no answer.*Timeout/);
  assert.deepEqual(waits.mock.calls[0]?.arguments, [15_000]);
});

test('a long message is cut only after the token is hidden', async (t) => {
  const { source, state } = await connect(t, [card('A-1')]);
  state.broken = { status: 500, body: `${'x'.repeat(280)}${TOKEN}` };
  await assert.rejects(source.list(), (error: Error) => !error.message.includes('pulse_pat'));
});

test('one card is read fresh, while the list is kept for a moment', async (t) => {
  const cards = [card('A-1')];
  const { source, asked } = await connect(t, cards);
  await source.list();
  Object.assign(cards[0] as object, { status: 'IN_PROGRESS' });
  assert.equal((await source.list())[0]?.status, 'ready');
  assert.equal((await source.get('A-1')).status, 'todo');
  assert.equal(asked.length, 2);
});
