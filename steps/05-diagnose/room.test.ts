import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { good, setUp } from './fixture.ts';

test('files left behind by the agent are gone afterwards', async () => {
  let room = '';
  const { run } = await setUp([good], async ({ cwd }) => {
    room = cwd;
    await writeFile(path.join(cwd, 'notes.txt'), 'scratch');
    await writeFile(path.join(cwd, 'src/total.ts'), 'edited');
  });
  await run();
  assert.equal(existsSync(path.join(room, 'notes.txt')), false);
  assert.equal(await readFile(path.join(room, 'src/total.ts'), 'utf8'), 'old\n');
});

test('a failing setup command returns needs-access with the end of its output', async () => {
  const setup = ['sh', '-c', 'echo registry login missing; exit 1'];
  const { agent, run } = await setUp([good], undefined, setup);
  const result = await run();
  assert.equal(result.kind, 'needs-access');
  assert.match(result.kind === 'needs-access' ? result.what : '', /registry login missing/);
  assert.equal(agent.tasks.length, 0);
});

test('a second run asks no agent', async () => {
  const { agent, run } = await setUp([good]);
  await run();
  assert.equal((await run()).kind, 'done');
  assert.equal(agent.tasks.length, 1);
});
