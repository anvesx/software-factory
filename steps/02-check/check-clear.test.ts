/** CheckStep with a clear ticket and edge cases. */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { reply, setUp, vague } from './check-rig.ts';

test('a clear ticket gives an intent record, asked once in an empty folder', async () => {
  const seen: string[][] = [];
  const { agent, step, context } = setUp([reply({})], async (task) => {
    seen.push(readdirSync(task.cwd));
  });
  assert.equal((await step(context)).kind, 'done');
  assert.deepEqual(await context.evidence.latest('intent'), {
    goal: 'Show 0.30',
    outOfScope: ['tax'],
  });
  const { worker, mode, prompt } = agent.tasks[0] ?? {};
  assert.deepEqual([worker, mode, seen], ['sonnet', 'read', [[]]]);
  assert.match(prompt ?? '', /V1-901: Add a login page/);
  assert.equal(prompt?.match(/V1-900|V1-902/g)?.length, 1);
  assert.equal((await step(context)).kind, 'done');
  assert.equal(agent.tasks.length, 1);
});

test('a vague ticket gives its questions, and the next prompt holds the answer', async () => {
  const { agent, step, context } = setUp([vague(['Which total?']), reply({})]);
  assert.deepEqual(await step(context), { kind: 'needs-decision', questions: ['Which total?'] });
  await context.evidence.add('answer', { author: 'asha', text: 'The cart total' });
  assert.equal((await step(context)).kind, 'done');
  assert.match(agent.tasks[1]?.prompt ?? '', /<answer>\nasha: The cart total\n<\/answer>/);
});

test('a ticket still vague after one answer fails', async () => {
  const { step, context } = setUp([vague([])]);
  await context.evidence.add('answer', { author: 'asha', text: 'Not sure' });
  assert.equal((await step(context)).kind, 'failed');
});
