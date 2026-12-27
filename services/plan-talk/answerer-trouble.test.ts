/** What the answerer does when the agent fails, the run moved on, or the store is away. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';

test('says why it could not answer, and does not try again', async () => {
  const { ask, look, chat, agent, lines } = await rig(['Yes'], async () => {
    throw new Error('the daily limit is reached');
  });
  await ask('Why?');
  await look();
  await look();
  const text = 'I could not answer that: the daily limit is reached. Ask again.';
  assert.deepEqual((await chat()).at(-1), { author: null, text });
  assert.equal(agent.tasks.length, 1);
  assert.match(lines[0] ?? '', /V1-900.*the daily limit is reached/);
});

test('a reason that ends its own sentence gets no second full stop', async () => {
  const { ask, look, chat } = await rig(['Yes'], async () => {
    throw new Error('Run gcloud auth login, then try again.');
  });
  await ask('Why?');
  await look();
  const text = 'I could not answer that: Run gcloud auth login, then try again. Ask again.';
  assert.equal((await chat()).at(-1)?.text, text);
});

test('an empty answer counts as a failed one', async () => {
  const { ask, look, chat } = await rig([' \n']);
  await ask('Why?');
  await look();
  assert.match((await chat()).at(-1)?.text ?? '', /could not answer that: the agent said nothing/);
});

test('a run that no longer waits gets no answer', async () => {
  const { ask, look, agent, store, run } = await rig(['Yes']);
  await ask('Why?');
  await store.save(run, { ...run, waitingFor: null }, 'factory', 'Moved on');
  await look();
  assert.equal(agent.tasks.length, 0);
});

test('a store that cannot be read is logged and never thrown', async () => {
  const { answerer, store, lines } = await rig([]);
  store.list = async () => {
    throw new Error('no database');
  };
  await answerer.tick();
  assert.match(lines[0] ?? '', /no database/);
});
