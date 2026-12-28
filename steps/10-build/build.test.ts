/** What the build step records and what it tells the agent. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { edit, setUp } from './fixture.ts';

test("an agent's edit inside the plan becomes a patch with the right tree", async () => {
  const { step, context, evidence, room, commit } = await setUp(edit('src/total.mjs', 'new\n'));
  assert.equal((await step(context)).kind, 'done');
  const patch = await evidence.latest('patch');
  assert.ok(patch);
  assert.equal(patch.base, commit);
  assert.equal(patch.worker, 'sonnet');
  assert.equal(patch.filesChanged, 2);
  assert.equal(patch.tree, await room.treeOf('HEAD'));
  assert.equal(await room.git('show', `${patch.commit}:src/total.mjs`), 'new\n');
});

test('a rename counts as one changed file, including names with newlines', async () => {
  const { step, context, evidence } = await setUp(async ({ cwd }) => {
    const { rename } = await import('node:fs/promises');
    await rename(`${cwd}/src/total.mjs`, `${cwd}/src/odd\nname.mjs`);
  });
  await evidence.add('plan', { summary: 'Rename it', steps: ['Rename'], paths: ['src'] });
  await step(context);
  assert.equal((await evidence.latest('patch'))?.filesChanged, 2);
});

test('attempt 2 uses the next worker and its prompt holds the feedback', async () => {
  const { step, context, evidence, agent } = await setUp(edit('src/total.mjs', 'new\n'));
  await evidence.add('feedback', { from: 'verify', problems: ['shows 0.30 failed'] });
  await step({ ...context, run: sampleRun({ attempt: 2 }) });
  assert.equal(agent.tasks[0]?.worker, 'codex');
  assert.equal(agent.tasks[0]?.mode, 'edit');
  assert.match(agent.tasks[0]?.prompt ?? '', /shows 0\.30 failed/);
});

test('the prompt holds no hidden test content and no hidden test name', async () => {
  const { step, context, agent } = await setUp();
  await step(context);
  const prompt = agent.tasks[0]?.prompt ?? '';
  assert.match(prompt, /expects 0\.30/);
  assert.doesNotMatch(prompt, /nine pence|secret/);
});

test('a later attempt with no edit records the earlier patch again', async () => {
  let turn = 0;
  const { step, context, evidence } = await setUp(async (task) => {
    turn += 1;
    if (turn === 1) await edit('src/total.mjs', 'new\n')(task);
  });
  await step(context);
  assert.equal((await step({ ...context, run: sampleRun({ attempt: 2 }) })).kind, 'done');
  const [first, second] = await evidence.all('patch');
  assert.ok(first);
  assert.deepEqual(second, first);
});

test('a backfill records the tests as the patch without asking an agent', async () => {
  const over = sampleTicket({ type: 'test-backfill' });
  const { step, context, evidence, agent, start } = await setUp(undefined, over);
  assert.equal((await step(context)).kind, 'done');
  assert.equal(agent.tasks.length, 0);
  assert.equal((await evidence.latest('patch'))?.commit, start);
});
