import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { git } from '#packages/git-room/git.ts';
import { GitRoom } from '#packages/git-room/room.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { good, setUp } from './fixture.ts';

async function pushToMain(url: string, content: string) {
  const home = await tempDir();
  const room = await GitRoom.open(home, url);
  await room.checkout(await room.commitOf('origin/main'));
  await room.write([{ path: 'src/total.ts', content }]);
  const commit = await room.commit('Newer');
  await git(['--git-dir', path.join(home, 'git'), 'push', '-q', url, `${commit}:refs/heads/main`]);
  return commit;
}

test('the record holds the commit the agent really read', async () => {
  let seen = '';
  const { remote, agent, context, run } = await setUp([good], async ({ cwd }) => {
    seen = await readFile(path.join(cwd, 'src/total.ts'), 'utf8');
  });
  const newest = await pushToMain(remote.url, 'new\n');
  assert.equal((await run()).kind, 'done');
  assert.equal(seen, 'new\n');
  assert.deepEqual(await context.evidence.latest('diagnosis'), {
    base: newest,
    cause: 'The total is not rounded.',
    files: ['src/total.ts'],
  });
  const [task] = agent.tasks;
  assert.equal(`${task?.worker} ${task?.mode}`, 'sonnet read');
  for (const given of ['0.30000000000000004', 'Round the total', 'Tax', 'Two decimals']) {
    assert.ok(task?.prompt.includes(given), given);
  }
});

test('a file that does not exist is refused and the agent is asked again with its name', async () => {
  const madeUp = JSON.stringify({ cause: 'x', files: ['src/made-up.ts'] });
  const { agent, context, run } = await setUp([madeUp, good], ({ cwd }) =>
    writeFile(path.join(cwd, 'src/made-up.ts'), 'planted'),
  );
  await run();
  assert.match(agent.tasks[1]?.prompt ?? '', /refused: .*src\/made-up\.ts/);
  assert.deepEqual((await context.evidence.latest('diagnosis'))?.files, ['src/total.ts']);
});
