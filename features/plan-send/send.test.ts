/** Sending all comments at once: one batch, stored once, or nothing. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { BATCH, world } from './rig.ts';

const comment = (text: string) => ({ section: 'Goal', quote: 'q', text });
const one = { comments: [comment('a')], note: '' };

test('3 comments give 3 records and one chat message from the person', async () => {
  const { evidence, send } = await world();
  const three = [comment('a'), comment('b'), comment('c')];
  assert.deepEqual(await send({ comments: three, note: '' }), { ok: true, repeated: false });
  assert.equal((await evidence.all('plan-comment')).length, 3);
  const [chat] = await evidence.all('plan-chat');
  assert.equal(chat?.author, 'mia@example.com');
  assert.equal(chat?.text, 'I left 3 comments on the plan. What should change?');
  assert.equal(chat?.batchId, BATCH);
});

test('the note becomes the chat text', async () => {
  const { evidence, send } = await world();
  await send({ comments: [comment('a')], note: ' Fix it ' });
  assert.equal((await evidence.latest('plan-chat'))?.text, 'Fix it');
});

test('one invalid comment stores nothing', async () => {
  const { evidence, send } = await world();
  await assert.rejects(send({ comments: [comment('a'), comment(' ')], note: '' }), BadRequest);
  assert.deepEqual(await evidence.all('plan-comment'), []);
  assert.deepEqual(await evidence.all('plan-chat'), []);
});

test('the same batch twice is stored once, even after the plan changed', async () => {
  const { evidence, send } = await world();
  await send(one);
  await evidence.add('plan', { summary: 'Second plan', steps: ['Add'], paths: ['src'] });
  assert.deepEqual(await send(one), { ok: true, repeated: true });
  assert.equal((await evidence.all('plan-comment')).length, 1);
});

test('a stale hash, a busy agent and a closed plan store nothing', async () => {
  const { evidence, send } = await world();
  await assert.rejects(send({ ...one, planHash: 'old' }), /The plan changed, look again\./);
  await evidence.add('plan-chat', { author: 'ben', text: '?', planHash: 'x' });
  await assert.rejects(send(one), /still answering/);
  assert.deepEqual(await evidence.all('plan-comment'), []);
  const closed = await world({ waitingFor: null });
  await assert.rejects(closed.send(one), /no longer waiting/);
});

test('0 or 21 comments, and a bad batch id, are refused', async () => {
  const { send } = await world();
  const many = Array.from({ length: 21 }, () => comment('a'));
  await assert.rejects(send({ comments: [], note: '' }), BadRequest);
  await assert.rejects(send({ comments: many, note: '' }), BadRequest);
  await assert.rejects(send({ ...one, batchId: 'nope' }), BadRequest);
});

test('the sent batch is posted to the thread, and a retry reuses its id', async () => {
  const { send, posted } = await world();
  await send(one);
  await send(one);
  assert.deepEqual(
    posted.map((said) => said.batchId),
    [BATCH, BATCH],
  );
  assert.equal(posted[0]?.text, 'I left 1 comment on the plan. What should change?\n\nOn “q”:\na');
});
