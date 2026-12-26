// Runs the whole tool on small sample repos, the way a person does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample } from './sample.ts';

const SIZE = `export function size(n: number): string {
  if (n > 10) return 'big';
  return 'small';
}
`;
const PORT = `export const isPort = (n: number) =>
  n >= 1;
`;
const TESTS_FOR_SIZE = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { size } from './size.ts';
import './port.ts';
test('size', () => {
  assert.equal(size(10), 'small');
  assert.equal(size(11), 'big');
});
`;
const HALF_TESTED = {
  'src/size.ts': SIZE,
  'src/port.ts': PORT,
  'src/size.test.ts': TESTS_FOR_SIZE,
};

test('exactly the untested condition is reported', async (t) => {
  const repo = sample(t, HALF_TESTED);
  const { code, output } = await repo.start('src/size.ts', 'src/port.ts').done;
  assert.equal(code, 1, output);
  assert.match(output, /src\/port\.ts:2\b.*>=.*>/);
  assert.doesNotMatch(output, /src\/size\.ts:\d/);
  assert.match(output, /2 noticed, 1 not noticed, 3 in total/);
  assert.equal(repo.changes(), '');
  assert.deepEqual(repo.leftovers(), []);
});

test('the wanted share decides the exit code', async (t) => {
  const repo = sample(t, HALF_TESTED);
  const run = (share: string) => repo.start('--at-least', share, 'src/size.ts', 'src/port.ts').done;
  assert.equal((await run('66')).code, 0);
  assert.equal((await run('67')).code, 1);
});

test('a run that could prove nothing stops with exit code 2', async (t) => {
  const failing =
    "import { test } from 'node:test';\ntest('no', () => { throw new Error('no'); });\n";
  const empty = "import { test } from 'node:test';\ntest('ok', () => {});\n";
  const cases: [string, string[], Record<string, string>][] = [
    ['no tests', ['src/size.ts'], { 'src/size.ts': SIZE }],
    ['failing tests', ['src/size.ts'], { 'src/size.ts': SIZE, 'src/size.test.ts': failing }],
    ['a test file without a test', ['src/size.ts'], { 'src/size.ts': SIZE, 'src/a.test.ts': '' }],
    [
      'nothing to break',
      ['src/a.ts'],
      { 'src/a.ts': 'export const a = 1;\n', 'src/a.test.ts': empty },
    ],
    ['no such file', ['src/b.ts'], { 'src/a.ts': SIZE, 'src/a.test.ts': empty }],
    ['no file named', [], { 'src/a.ts': SIZE, 'src/a.test.ts': empty }],
  ];
  for (const [name, args, files] of cases) {
    const repo = sample(t, files);
    const { code, output } = await repo.start(...args).done;
    assert.equal(code, 2, `${name}: ${output}`);
    assert.notEqual(output.trim(), '', name);
    assert.doesNotMatch(output, /\n\s+at /, `${name} shows a stack trace`);
    assert.deepEqual(repo.leftovers(), [], name);
  }
});
