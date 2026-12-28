/** A batch id stands for one batch: sent again it is a repeat, with other words it is refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { world } from './rig.ts';

const comment = (text: string, over = {}) => ({ section: 'Goal', quote: 'q', text, ...over });
const batch = { comments: [comment('a'), comment('b')], note: 'Fix it' };
const REFUSED = /already sent with other words/;

test('a stored batch id with anything different is refused, stores and posts nothing', async () => {
  const { evidence, send, posted } = await world();
  await send(batch);
  const others = [
    { ...batch, comments: [comment('a')] },
    { ...batch, comments: [comment('b'), comment('a')] },
    { ...batch, comments: [comment('a'), comment('b', { section: 'Risks' })] },
    { ...batch, comments: [comment('a'), comment('b', { quote: 'other' })] },
    { ...batch, note: 'Other' },
  ];

  for (const other of others) await assert.rejects(send(other), REFUSED);

  assert.equal((await evidence.all('plan-comment')).length, 2);
  assert.equal(posted.length, 1);
});

test('a note with spaces around it is still the same batch', async () => {
  const { send } = await world();
  await send(batch);
  const spaced = { comments: [comment('a'), comment('b')], note: ' Fix it ' };

  assert.deepEqual(await send(spaced), { ok: true, repeated: true });
});

test('of two different batches sent at once under one id, only one is taken', async () => {
  const { evidence, send } = await world();
  const sent = await Promise.allSettled([send(batch), send({ ...batch, note: 'Other' })]);

  assert.deepEqual(sent.map((one) => one.status).sort(), ['fulfilled', 'rejected']);
  assert.equal((await evidence.all('plan-chat')).length, 1);
});
