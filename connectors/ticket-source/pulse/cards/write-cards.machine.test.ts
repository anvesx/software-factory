/** Proves the connector writes only a comment and the done status, and sees its own writes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

test('two comments are both sent, in order, with their authors', async (t) => {
  const { source, writes } = await connect(t, [card('A-1')]);
  await source.comment('A-1', 'ana', 'first\nsecond line');
  await source.comment('A-1', 'bo', 'third');
  assert.deepEqual(
    writes().map(({ route, body }) => [route, body]),
    [
      ['POST /api/tasks/card-A-1/comments', { body: 'ana: first\nsecond line' }],
      ['POST /api/tasks/card-A-1/comments', { body: 'bo: third' }],
    ],
  );
});

test('closing sends the done status and nothing else, and is seen at once', async (t) => {
  const { source, writes } = await connect(t, [card('A-1')]);
  assert.equal((await source.get('A-1')).status, 'ready');
  await source.close('A-1');
  await source.close('A-1');
  assert.equal((await source.get('A-1')).status, 'closed');
  assert.deepEqual(
    new Set(writes().map((ask) => JSON.stringify([ask.route, ask.body]))),
    new Set([JSON.stringify(['PATCH /api/tasks/card-A-1', { status: 'COMPLETED' }])]),
  );
});

test('reads for a run share one new request, and the list keeps an answer for five seconds', async (t) => {
  const { source, asked, state } = await connect(t, [card('A-1'), card('A-2')]);
  await Promise.all([source.list(), source.get('A-1'), source.get('A-2')]);
  await source.list();
  assert.equal(asked.length, 2);
  state.now += 5_000;
  await source.list();
  assert.equal(asked.length, 3);
});
