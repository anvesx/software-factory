/** The largest plan that is still fine, and sources that only look like sources. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { good, repoFiles, setUp, study } from '../fixtures.ts';

const withSource = (source: object) => ({
  ...good,
  study: { ...study, today: [{ says: 'As it is', sources: [source] }] },
});

test('a plan right at every limit is accepted', async () => {
  const twelve = Array.from({ length: 12 }, (_, i) => `Step ${i}`);
  const { context, run } = await setUp({ ...good, summary: 'x'.repeat(600), steps: twelve });
  await run();
  const plan = await context.evidence.latest('plan');
  assert.equal(plan?.summary.length, 600);
  assert.deepEqual(plan?.steps, twelve);
});

test('the first line of a file, and a quote of eight letters, are sources', async () => {
  const quote = (repoFiles['src/a.ts'].split('\n')[0] ?? '').slice(0, 8);
  assert.equal(quote.length, 8);
  const { context, run } = await setUp(withSource({ path: 'src/a.ts', quote }));
  await run();
  const plan = await context.evidence.latest('plan');
  assert.deepEqual(plan?.study?.today[0]?.sources, [{ path: 'src/a.ts', line: 1, quote }]);
});

test('a name that moves is not a change, even with the right title', async () => {
  const { agent, run } = await setUp(withSource({ commit: 'HEAD', quote: 'Start' }), good);
  await run();
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: HEAD is not a change in this code/);
});

test('the number of a file is not a change', async () => {
  const input = repoFiles['src/a.ts'];
  const file = execFileSync('git', ['hash-object', '--stdin'], { input }).toString().trim();
  const { agent, run } = await setUp(withSource({ commit: file, quote: 'Start' }), good);
  await run();
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: [0-9a-f]{40} is not a change in this code/);
});

test('a file with two dots in its name is a plain path', async () => {
  const { context, run } = await setUp({ ...good, paths: ['src/a.ts', 'src/a..b.ts'] });
  await run();
  const plan = await context.evidence.latest('plan');
  assert.deepEqual(plan?.paths, ['src/a.ts', 'src/a..b.ts']);
});

test('a text that is too long is told so in characters, not entries', async () => {
  const long = { ...good, study: { ...study, risks: [{ risk: 'x'.repeat(601), answer: 'y' }] } };
  const { agent, run } = await setUp(long, good);
  await run();
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: .*must hold 0 to 600 characters/);
});
