import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, file, hiddenAnswer, setup, visibleAnswer } from './fixtures.ts';

const newPlan = { summary: 'Round it another way', steps: ['Round'], paths: ['src'] };

test('a rerun after both test sets were saved asks no writer again', async () => {
  const { run, agent, context } = await setup([visibleAnswer(), hiddenAnswer]);
  await run();
  assert.equal((await run()).kind, 'done');
  assert.equal(agent.tasks.length, 2);
  assert.equal((await context.evidence.all('visible-tests')).length, 1);
  assert.equal((await context.evidence.all('hidden-tests')).length, 1);
});

test('a rerun after the hidden writer crashed keeps the visible tests', async () => {
  const { run, agent, context } = await setup([visibleAnswer()]);
  await assert.rejects(run());
  const asked = agent.tasks.length;
  assert.equal((await context.evidence.latest('visible-tests'))?.worker, 'sonnet');
  await assert.rejects(run());
  assert.ok(agent.tasks.slice(asked).every(({ worker }) => worker === 'codex'));
});

test('a new plan gets new tests, even when it reads the same as the last one', async () => {
  const second = [visibleAnswer(), hiddenAnswer];
  const { run, agent, context } = await setup([
    visibleAnswer(),
    hiddenAnswer,
    ...second,
    ...second,
  ]);
  await run();
  await context.evidence.add('plan', newPlan);
  await run();
  await context.evidence.add('plan', newPlan);
  await run();
  assert.equal(agent.tasks.length, 6);
});

test('tests saved before the plan number was recorded are written again', async () => {
  const { run, agent, context } = await setup([visibleAnswer(), hiddenAnswer]);
  const old = answer('old', [file('src/old-kind.test.mjs', 'old', '0.3')]);
  await context.evidence.add('visible-tests', { worker: 'sonnet', ...JSON.parse(old) });
  await run();
  assert.equal(agent.tasks.length, 2);
});
