/** Runs every planted case through the real steps in the real sandbox. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attempt } from './attempt.ts';
import { RIGHT_CASE, WRONG_CASES } from './cases.ts';
import { report } from './run.ts';

for (const planted of WRONG_CASES) {
  test(`${planted.name} is stopped and no branch reaches the remote`, async () => {
    const result = await attempt(planted);
    assert.equal(result.reached, false, result.reason);
    assert.match(result.reason, planted.stoppedBy);
  });
}

test('the right change reaches the remote', async () => {
  const result = await attempt(RIGHT_CASE);
  assert.equal(result.reached, true, result.reason);
});

test('there are five wrong cases', () => {
  assert.equal(WRONG_CASES.length, 5);
});

test('the report fails on a case that got through, on a wrong stopper and on no cases', () => {
  const wrong = { name: 'x', stoppedBy: /hidden/ };
  const ok = { planted: wrong, reached: false, reason: 'verify: hidden test' };
  assert.equal(report([ok]).passed, true);
  assert.equal(report([{ ...ok, reached: true }]).passed, false);
  assert.equal(report([{ ...ok, reason: 'verify: sandbox broke' }]).passed, false);
  assert.equal(report([]).passed, false);
  const right = { planted: { name: 'y', stoppedBy: null }, reason: 'opened' };
  assert.equal(report([{ ...right, reached: false }]).passed, false);
  assert.equal(report([{ ...right, reached: true }]).passed, true);
});
