// Shows that endless test runs are stopped, and that Ctrl-C cleans up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample } from './sample.ts';

const LOOP = `export function count(to: number): number {
  let n = 0;
  while (n !== to) n = n + 1;
  return n;
}
`;
const TEST_FOR_LOOP = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { count } from './count.ts';
test('count', () => assert.equal(count(3), 3));
`;

test('a break that never ends counts as noticed', async (t) => {
  const repo = sample(t, { 'src/count.ts': LOOP, 'src/count.test.ts': TEST_FOR_LOOP });
  const { code, output } = await repo.start('--min-seconds', '2', 'src/count.ts').done;
  assert.equal(code, 0, output);
  assert.match(output, /2 noticed, 0 not noticed, 2 in total/);
  assert.deepEqual(repo.leftovers(), []);
});

test('Ctrl-C stops the test runs and leaves nothing behind', async (t) => {
  const repo = sample(t, { 'src/count.ts': LOOP, 'src/count.test.ts': TEST_FOR_LOOP });
  const run = repo.start('--min-seconds', '60', 'src/count.ts');
  const finished = run.done.then(() => true);
  // Six seconds is past the clean run, so an endless test run is going on.
  assert.equal(await Promise.race([finished, wait(6000)]), undefined, 'it ended too early');
  run.child.kill('SIGINT');
  const { code } = await run.done;
  assert.equal(code, 130);
  assert.equal(repo.changes(), '');
  assert.deepEqual(repo.leftovers(), []);
});

const wait = (ms: number) =>
  new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms));
