import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runUsage } from './usage-rig.ts';
import { microsPerSolved, notSolved, solved, successRate, sumCosts } from './usage-sums.ts';

const closed = runUsage();
const failed = runUsage({ state: 'failed' });
const cancelled = runUsage({ state: 'cancelled' });
const building = runUsage({ state: 'building' });
const waiting = runUsage({ state: 'pr-pending' });

test('a run that goes on counts as neither solved nor unsolved', () => {
  const runs = [closed, failed, cancelled, building, waiting];
  assert.deepEqual([solved(runs), notSolved(runs)], [1, 2]);
  assert.equal(successRate(runs), 1 / 3);
});

test('there is no rate before a run has ended, and zero when none was solved', () => {
  assert.equal(successRate([]), null);
  assert.equal(successRate([building]), null);
  assert.equal(successRate([failed]), 0);
});

test('a solved ticket carries the cost of the failed and running ones', () => {
  assert.equal(microsPerSolved([closed, closed, failed]), 150);
  assert.equal(microsPerSolved([closed, building]), 200);
});

test('there is no cost per solved ticket when none was solved', () => {
  assert.equal(microsPerSolved([]), null);
  assert.equal(microsPerSolved([failed]), null);
});

test('a solved ticket with no saved cost does not make the others look cheaper', () => {
  const old = runUsage({ micros: 0 });
  assert.equal(microsPerSolved([old]), null);
  assert.equal(microsPerSolved([old, closed]), 100);
});

test('costs add up field by field and carry nothing else along', () => {
  assert.deepEqual(sumCosts([closed, failed]), {
    micros: 200,
    estimatedMicros: 20,
    inputTokens: 80,
    outputTokens: 8,
    callsWithoutTokens: 2,
  });
  assert.equal(sumCosts([]).micros, 0);
});
