/** Leaving a comment on a part of the plan, and asking the agent about it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { world } from './setup.ts';

const refused = (message: string) => ({ name: 'BadRequest', message });

test('a comment holds who, where, which words and what', async () => {
  const { planned, call, evidence } = await world();
  const planHash = await planned('First plan');
  const body = { planHash, section: ' Tasks ', quote: 'Add', text: ' Why add? ' };
  await call('plan/comments', body);
  assert.deepEqual(await evidence.all('plan-comment'), [
    {
      ...{ id: 'c1', author: 'mia@example.com', section: 'Tasks' },
      ...{ quote: 'Add', text: 'Why add?', planHash },
    },
  ]);
});

test('a question waits for the agent, and a second one has to wait too', async () => {
  const { planned, call, look, evidence } = await world();
  const planHash = await planned('First plan');
  await call('plan/ask', { planHash, text: 'Why?' });
  assert.equal((await look()).answering, true);
  const again = call('plan/ask', { planHash, text: 'And?' });
  await assert.rejects(again, refused('The agent is still answering. Wait a moment.'));
  await evidence.add('plan-chat', { author: null, text: 'Because.', planHash });
  assert.equal((await look()).answering, false);
  await call('plan/ask', { planHash, text: 'And?' });
  assert.equal((await evidence.all('plan-chat')).length, 3);
});

for (const [path, extra] of [
  ['plan/comments', { section: 'Goal', quote: '' }],
  ['plan/ask', {}],
] as const) {
  test(`${path} refuses what cannot be used, and stores nothing`, async () => {
    const { planned, call, evidence } = await world();
    const planHash = await planned('First plan');
    const send = (over: object) => call(path, { planHash, text: 'Hm', ...extra, ...over });
    await assert.rejects(send({ text: '  ' }), refused('Write something first.'));
    await assert.rejects(send({ text: 7 }), refused('Write something first.'));
    await assert.rejects(send({ text: 'a'.repeat(4001) }), refused('Keep it to 4,000 characters.'));
    await assert.rejects(send({ planHash: 'old' }), refused('The plan changed, look again.'));
    await assert.rejects(call(path, null), refused('The plan changed, look again.'));
    assert.deepEqual(await evidence.all('plan-comment'), []);
    assert.deepEqual(await evidence.all('plan-chat'), []);
    await send({ text: 'a'.repeat(4000) });
  });

  test(`${path} is closed once the plan no longer waits`, async () => {
    const { planned, call } = await world({ state: 'building', waitingFor: null });
    const planHash = await planned('First plan');
    const late = call(path, { planHash, text: 'Hm', ...extra });
    await assert.rejects(late, refused('This plan is no longer waiting for an answer.'));
  });
}

test('a comment needs its part, and a short quote', async () => {
  const { planned, call } = await world();
  const planHash = await planned('First plan');
  const send = (over: object) =>
    call('plan/comments', { planHash, section: 'Goal', quote: '', text: 'Hm', ...over });
  const noPart = refused('Say which part of the plan this is about.');
  await assert.rejects(send({ section: '' }), noPart);
  await assert.rejects(send({ section: 'a'.repeat(201) }), noPart);
  await assert.rejects(send({ quote: 'a'.repeat(1001) }), refused('Mark a shorter piece of text.'));
  await send({ quote: 'a'.repeat(1000), section: 'a'.repeat(200) });
});
