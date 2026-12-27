/** How many files each writer may send, and what each is told about the checks. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, file, SOURCE, setup, visibleAnswer } from '../fixtures.ts';

const ROUNDED = 'export const total = (a, b) => Math.round((a + b) * 100) / 100;\n';
const copies = (count: number) =>
  answer('ignored', Array(count).fill({ path: 'src/total.mjs', content: SOURCE }));
const backfill = (answers: string[]) => setup(answers, { type: 'test-backfill' }, ROUNDED);
const reasonOf = async (made: Awaited<ReturnType<typeof setup>>) => {
  const result = await made.run();
  return result.kind === 'failed' ? result.reason : result.kind;
};

test('12 broken copies are accepted and 13 are refused, as are 5 test files', async () => {
  assert.equal(await reasonOf(await backfill([visibleAnswer(), copies(12)])), 'done');
  const many = copies(13);
  const over = await backfill([visibleAnswer(), many, many, many]);
  assert.match(await reasonOf(over), /1 to 12 files/);
  const tests = [1, 2, 3, 4, 5].map((n) => file(`src/t${n}.test.mjs`, `t${n}`, '0.3'));
  const five = answer('t1', tests);
  assert.match(await reasonOf(await setup([five, five, five])), /1 to 4 files/);
});

test('a writer of new tests is told which tests must fail today and which must pass', async () => {
  for (const type of ['bug-fix', 'small-feature'] as const) {
    const made = await setup([visibleAnswer(), visibleAnswer('0.3', 'src/hidden.test.mjs')], {
      type,
    });
    await made.run();
    for (const { prompt } of made.agent.tasks) {
      assert.match(prompt, /a test of new behaviour must fail today/i);
      assert.match(prompt, /must stay the same must pass today, and must assert the right result/);
      assert.match(prompt, /never assert a wrong result to make a test fail/i);
      assert.match(prompt, /at least one test must fail today/i);
      assert.doesNotMatch(prompt, /passes today is refused|inside the same test/);
      assert.match(prompt, /at most 4 files/);
    }
  }
});

test('the writer of broken copies is told to break every example with up to 12', async () => {
  const made = await backfill([visibleAnswer(), copies(1)]);
  await made.run();
  const prompt = made.agent.tasks[1]?.prompt ?? '';
  assert.match(prompt, /at most 12 files/);
  assert.match(prompt, /together the copies must break every example the ticket names/i);
  assert.match(prompt, /one bug in each copy/);
});
