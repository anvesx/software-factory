import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { file, hiddenAnswer, setup, visibleAnswer } from './fixtures.ts';
import { specifyStep } from './specify.ts';

async function refused(first: string, reason: RegExp) {
  const made = await setup([first, first, first]);
  const result = await made.run();
  assert.equal(result.kind, 'failed');
  assert.match(result.kind === 'failed' ? result.reason : '', reason);
  assert.equal(await made.context.evidence.latest('visible-tests'), null);
  return made;
}

test('failing tests become evidence, with the tidied content', async () => {
  const { run, context, agent } = await setup([visibleAnswer(), hiddenAnswer]);
  assert.equal((await run()).kind, 'done');
  const visible = await context.evidence.latest('visible-tests');
  const hidden = await context.evidence.latest('hidden-tests');
  assert.deepEqual([visible?.worker, hidden?.worker], ['sonnet', 'codex']);
  assert.deepEqual([visible?.names, hidden?.names], [['rounds'], ['rounds too']]);
  assert.match(visible?.files[0]?.content ?? '', /\/\/ tidied/);
  assert.equal(hidden?.files[0]?.path, 'src/hidden.test.mjs');
  assert.equal(agent.tasks[0]?.mode, 'read');
});

test('a test that already passes on today’s code is refused', async () => {
  await refused(visibleAnswer('0.1 + 0.2'), /rounds: passed/);
});

test('a test file that does not load is refused as not-run', async () => {
  const broken = { path: 'src/a.test.mjs', content: "import './missing.mjs';\n" };
  await refused(JSON.stringify({ files: [broken], names: ['rounds'] }), /rounds: not-run/);
});

test('a test path outside the ticket’s folders and one that exists are refused', async () => {
  await refused(visibleAnswer('0.3', 'lib/a.test.mjs'), /lib\/a\.test\.mjs is outside/);
  await refused(visibleAnswer('0.3', 'src/../lib/a.test.mjs'), /not a plain path/);
  await refused(visibleAnswer('0.3', 'src/old.test.mjs'), /old\.test\.mjs already exists/);
});

test('a hidden file without hidden in its name is refused', async () => {
  const plain = JSON.stringify({ files: [file('src/b.test.mjs', 'b', '0.3')], names: ['b'] });
  const { run } = await setup([visibleAnswer(), plain, plain, plain]);
  const result = await run();
  assert.match(result.kind === 'failed' ? result.reason : '', /hidden in its name/);
});

test('the hidden writer’s prompt holds nothing from the plan or the diagnosis', async () => {
  const { run, agent } = await setup([visibleAnswer(), hiddenAnswer]);
  await run();
  assert.match(agent.tasks[0]?.prompt ?? '', /CAUSEMARK[\s\S]*PLANMARK|PLANMARK[\s\S]*CAUSEMARK/);
  assert.doesNotMatch(agent.tasks[1]?.prompt ?? '', /CAUSEMARK|PLANMARK|STEPMARK|rounds/);
  assert.match(agent.tasks[1]?.prompt ?? '', /0\.30000000000000004[\s\S]*src\/total\.mjs/);
});

test('the room is clean after a failure', async () => {
  const { workDir } = await refused(visibleAnswer('0.1 + 0.2'), /passed/);
  const left = await readdir(path.join(workDir, 'run-1', 'read', 'files', 'src'));
  assert.deepEqual(left.sort(), ['old.test.mjs', 'total.mjs']);
});

test('one worker may not write both sets', () => {
  const agent = new FakeAgent([]);
  const deps = { agent, sandbox: openSandbox(), workDir: '/nowhere' };
  assert.throws(() => specifyStep({ ...deps, visibleAgent: 'glm', hiddenAgent: 'glm' }), /both/);
});
