import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brokenRules, isTestFile } from './rules.ts';

const rules = {
  allowedPaths: ['src', 'AGENTS.md', '.github'],
  protectedPaths: ['src/generated'],
  approvedTests: ['src/new.test.ts'],
};
const broken = (path: string, status = 'M', mode = '100644') =>
  brokenRules([{ path, status, mode }], rules);

test('a normal change inside the plan is accepted', () => {
  assert.deepEqual(broken('src/total.ts'), []);
  assert.deepEqual(broken('src/new.test.ts', 'M'), []);
});

test('protected files are refused even when the plan lists them', () => {
  for (const path of [
    'AGENTS.md',
    '.github/workflows/a.yml',
    'src/generated/x.ts',
    'src/CLAUDE.md',
  ]) {
    assert.match(broken(path)[0] ?? '', /protected/);
  }
});

test('links and submodules are refused', () => {
  assert.match(broken('src/link', 'A', '120000')[0] ?? '', /link/);
  assert.match(broken('src/sub', 'A', '160000')[0] ?? '', /link/);
});

test('a look-alike folder is outside the plan', () => {
  assert.match(broken('src-other/a.ts')[0] ?? '', /outside/);
});

test('an existing test may not be edited or deleted', () => {
  assert.match(broken('src/old.test.ts', 'M')[0] ?? '', /existing test/);
  assert.match(broken('src/old.test.ts', 'D', '000000')[0] ?? '', /existing test/);
});

test('a test file is known by its folder or its name', () => {
  for (const path of [
    'a.test.ts',
    'src/a.spec.js',
    'src/tests/a.mjs',
    'test/a.py',
    '__tests__/a.js',
  ]) {
    assert.ok(isTestFile(path), path);
  }
  for (const path of ['src/contest.mjs', 'src/testing/a.ts', 'src/tests']) {
    assert.ok(!isTestFile(path), path);
  }
});
