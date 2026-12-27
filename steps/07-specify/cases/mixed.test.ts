/** Sets of new tests in which not every test ends the same way on today's code. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, file, setup, visibleAnswer } from '../fixtures.ts';

// Today's total(0.1, 0.2) is not rounded, so `0.3` fails and the plain sum passes.
const REFUSED = /At least one test must fail on today’s code\. Got adds: passed, sums: passed$/;

function both(other: { path: string; content: string }) {
  return answer(['rounds', 'adds'], [fails(), other]);
}

function fails(path = 'src/a.test.mjs') {
  return file(path, 'rounds', '0.3');
}

function allPass(first: string, second: string) {
  return answer(['adds', 'sums'], [passes(first), passes(second, 'sums')]);
}

function passes(path = 'src/b.test.mjs', name = 'adds') {
  return file(path, name, '0.1 + 0.2');
}

function thrice(value: string) {
  return reasonOf([value, value, value]);
}

async function reasonOf(answers: string[]) {
  const made = await setup(answers);
  const result = await made.run();
  assert.equal(await made.context.evidence.latest('visible-tests'), null);
  return result.kind === 'failed' ? result.reason : result.kind;
}

test('a failing test and a passing one are accepted in both sets', async () => {
  const hidden = answer(
    ['rounds', 'adds'],
    [fails('src/a.hidden.test.mjs'), passes('src/b.hidden.test.mjs')],
  );
  const { run, context } = await setup([both(passes()), hidden]);
  assert.equal((await run()).kind, 'done');
  for (const kind of ['visible-tests', 'hidden-tests'] as const) {
    assert.deepEqual((await context.evidence.latest(kind))?.names, ['rounds', 'adds']);
  }
});

test('a set in which every test passes is refused, naming each result', async () => {
  assert.match(await thrice(allPass('src/a.test.mjs', 'src/b.test.mjs')), REFUSED);
});

test('a hidden set must fail a test of its own', async () => {
  const hidden = allPass('src/a.hidden.test.mjs', 'src/b.hidden.test.mjs');
  const { run, context } = await setup([visibleAnswer(), hidden, hidden, hidden]);
  const result = await run();
  assert.match(result.kind === 'failed' ? result.reason : '', REFUSED);
  assert.equal(await context.evidence.latest('hidden-tests'), null);
});

test('a crash is refused beside a passing test, and only the crashed one is named', async () => {
  const content = `import { test } from 'node:test';\ntest('rounds', () => null.total);\n`;
  const crash = answer(['rounds', 'adds'], [{ path: 'src/a.test.mjs', content }, passes()]);
  assert.match(await thrice(crash), /fail on an assertion[^\n]*Crashed: rounds\n/);
});

test('a test that never ran is refused beside a failing one', async () => {
  const unloadable = { path: 'src/b.test.mjs', content: "import './missing.mjs';\n" };
  const reason = await thrice(both(unloadable));
  assert.match(reason, /Every test must run\. Got rounds: failed, adds: not-run\n/);
  assert.match(reason, /Cannot find module/);
});
