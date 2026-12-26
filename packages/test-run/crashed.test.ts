import assert from 'node:assert/strict';
import { test } from 'node:test';
import { writeFiles } from '#packages/git-room/write-files.ts';
import { FakeSandbox } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import { runTestsWithOutput } from './run-tests.ts';

const HEAD = `import assert from 'node:assert/strict';\nimport { describe, test } from 'node:test';\n`;
const ASSERTS = `test('adds (a+b) [1].*$', () => assert.equal(1, 2));\n`;
const CRASHES = `test('crashes', () => null.x);\n`;

async function crashedIn(body: string, names: string[]) {
  const room = await tempDir();
  const files = [{ path: 'a.test.mjs', content: HEAD + body }];
  await writeFiles(room, files);
  const set = { worker: 'w', files, names };
  const found = await runTestsWithOutput(openSandbox(), sampleRepo(), room, set);
  assert.deepEqual(
    found.outcomes.map((each) => each.result),
    names.map(() => 'failed'),
  );
  return found.crashed;
}

test('only the test that crashed is called crashed, in either order', async () => {
  const names = ['adds (a+b) [1].*$', 'crashes'];
  assert.deepEqual(await crashedIn(ASSERTS + CRASHES, names), ['crashes']);
  assert.deepEqual(await crashedIn(CRASHES + ASSERTS, names), ['crashes']);
});

test('a crash cannot print the asserted line from its own message', async () => {
  const body = `test('sly', () => { throw new Error("x\\ncode: 'ERR_ASSERTION'"); });`;
  assert.deepEqual(await crashedIn(body, ['sly']), ['sly']);
});

test('an assertion message that looks like a report does not end the report', async () => {
  const body = `test('quotes', () => assert.fail('x\\nnot ok 9 - other'));`;
  assert.deepEqual(await crashedIn(body, ['quotes']), []);
});

test('a nested test’s report ends where its parent is reported', async () => {
  const body = `describe('group', () => { ${CRASHES} });\n${ASSERTS}`;
  assert.deepEqual(await crashedIn(body, ['crashes', 'adds (a+b) [1].*$']), ['crashes']);
});

test('the last report in the output runs to its end', async () => {
  const output = "not ok 1 - a\n  ---\n  code: 'ERR_ASSERTION'";
  const sandbox = new FakeSandbox(() => ({ exitCode: 1, output, timedOut: false }));
  const set = { worker: 'w', files: [], names: ['a'] };
  const found = await runTestsWithOutput(sandbox, sampleRepo(), '/nowhere', set);
  assert.deepEqual(found.crashed, []);
});
