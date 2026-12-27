/** The agent answers a question about a plan once, and never asks for money twice by itself. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';

test('answers from the ticket, the plan, the comments, the talk and the code', async () => {
  const { ask, comment, look, chat, agent } = await rig(['Because of `a.ts:3`.\n']);
  await comment('Too wide');
  await ask('Why?');
  await look();
  assert.deepEqual((await chat()).at(-1), { author: null, text: 'Because of `a.ts:3`.' });
  const [task] = agent.tasks;
  assert.ok(task);
  assert.deepEqual([task.mode, task.cwd, task.worker], ['read', '/room', 'gemini-pro']);
  for (const part of ['Round the total', 'First plan', 'Too wide', 'Why?']) {
    assert.ok(task.prompt.includes(part), part);
  }
});

test('leaves out the talk about an older plan', async () => {
  const { ask, planned, look, agent } = await rig(['Yes']);
  await ask('An old question');
  await planned('Second plan');
  await look();
  assert.equal(agent.tasks.length, 0);
  await ask('A new question');
  await look();
  assert.ok(!agent.tasks[0]?.prompt.includes('An old question'));
});

test('two looks at once give one answer, and an answered question stays answered', async () => {
  const { ask, answerer, look, agent } = await rig(['Yes', 'Twice']);
  await ask('Why?');
  await Promise.all([answerer.tick(), answerer.tick()]);
  await answerer.idle();
  await look();
  assert.equal(agent.tasks.length, 1);
});

test('a look does not wait for a slow answer', async () => {
  let finish: () => void = () => undefined;
  const slow = new Promise<void>((resolve) => {
    finish = () => resolve();
  });
  const { ask, answerer, chat } = await rig(['Yes'], () => slow);
  await ask('Why?');
  await answerer.tick();
  assert.equal((await chat()).length, 1);
  finish();
  await answerer.idle();
  assert.equal((await chat()).length, 2);
});

test('a second question is answered as well', async () => {
  const { ask, look, chat, agent } = await rig(['One', 'Two']);
  await ask('Why?');
  await look();
  await ask('And then?');
  await look();
  assert.equal(agent.tasks.length, 2);
  assert.deepEqual((await chat()).at(-1), { author: null, text: 'Two' });
});
