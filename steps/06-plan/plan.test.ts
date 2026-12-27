import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { good, repoFiles, setUp } from './fixtures.ts';

test('a good answer becomes the plan record', async () => {
  const { context, agent, workDir, run } = await setUp(good);
  assert.equal((await run()).kind, 'done');
  assert.deepEqual(await context.evidence.latest('plan'), good);
  const [task] = agent.tasks;
  assert.equal(task?.worker, 'sonnet');
  assert.equal(task?.mode, 'read');
  assert.equal(task?.cwd, path.join(workDir, 'run-1', 'read', 'files'));
  assert.equal(await readFile(path.join(task.cwd, 'src/a.ts'), 'utf8'), repoFiles['src/a.ts']);
});

test("a path outside the ticket's folders is refused and asked again", async () => {
  const { context, agent, run } = await setUp({ ...good, paths: ['docs/a.md'] }, good);
  await run();
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: docs\/a\.md is outside/);
  assert.deepEqual(await context.evidence.all('plan'), [good]);
});

test('a protected path is refused', async () => {
  const bad = { ...good, paths: ['src/keys/a.ts'] };
  const { context, run } = await setUp(bad, bad, bad);
  await assert.rejects(run(), /src\/keys\/a\.ts is protected/);
  assert.equal(await context.evidence.latest('plan'), null);
});

test('a plan of the wrong size or with a loose path is refused', async () => {
  const bad = [
    { summary: 'x'.repeat(601) },
    { steps: [] },
    { paths: Array.from({ length: 13 }, (_, i) => `src/${i}.ts`) },
    ...['src/', 'src/../a.ts', 'src/*.ts', 'src/a b.ts'].map((each) => ({ paths: [each] })),
  ];
  for (const over of bad) {
    const answer = { ...good, ...over };
    const { run } = await setUp(answer, answer, answer);
    await assert.rejects(run(), /no usable answer/, JSON.stringify(over));
  }
});

test('a second run asks no agent', async () => {
  const { context, agent, run } = await setUp(good);
  await run();
  assert.equal((await run()).kind, 'done');
  assert.equal(agent.tasks.length, 1);
  assert.equal((await context.evidence.all('plan')).length, 1);
});

test('the prompt carries the facts the factory found, as outside text', async () => {
  const { agent, run } = await setUp(good);
  await run();
  const prompt = agent.tasks[0]?.prompt ?? '';
  assert.match(prompt, /<facts>\n[\s\S]*src\/b\.ts[\s\S]*docs\/money\.md[\s\S]*\n<\/facts>/);
});
