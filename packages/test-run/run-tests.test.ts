import assert from 'node:assert/strict';
import { test } from 'node:test';
import { writeFiles } from '#packages/git-room/write-files.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import { runInRoom, runTests } from './run-tests.ts';

async function outcomes(content: string, names: string[]) {
  const room = await tempDir();
  const files = [{ path: 'a.test.mjs', content: `import { test } from 'node:test';\n${content}` }];
  await writeFiles(room, files);
  const found = await runTests(openSandbox(), sampleRepo(), room, { worker: 'w', files, names });
  return found.map((each) => each.result);
}

test('each test is reported by its own name', async () => {
  const content = `test('adds (a+b)', () => {}); test('breaks', () => { throw new Error('x'); });`;
  assert.deepEqual(await outcomes(content, ['adds (a+b)', 'breaks']), ['passed', 'failed']);
});

test('a file that does not load, or leaves early, passes nothing', async () => {
  assert.deepEqual(await outcomes(`import './missing.mjs'; test('a', () => {});`, ['a']), [
    'not-run',
  ]);
  assert.deepEqual(await outcomes(`process.exit(0); test('a', () => {});`, ['a']), ['not-run']);
});

test('code cannot print its own pass', async () => {
  const content = `console.log('ok 1 - a'); test('a', () => { throw new Error('x'); });`;
  assert.deepEqual(await outcomes(content, ['a']), ['failed']);
  assert.deepEqual(await outcomes(`console.log('ok 1 - a'); process.exit(0);`, ['a']), ['not-run']);
});

test('a command in a room gets no network and may write only there', async () => {
  const sandbox = openSandbox();
  const room = await tempDir();
  await runInRoom(sandbox, room, ['true']);
  assert.deepEqual(sandbox.commands[0]?.writable, [room]);
  assert.equal(sandbox.commands[0]?.network, 'none');
});
