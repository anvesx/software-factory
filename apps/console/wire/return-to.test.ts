/** After signing in, a person lands on the plan they came for and nowhere else. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planToReturnTo } from './return-to.ts';

function memory(value: string | null) {
  const kept = { value };
  return {
    kept,
    getItem: () => kept.value,
    removeItem: () => {
      kept.value = null;
    },
  };
}

test('gives back the plan page once', () => {
  const store = memory('/plan.html?run=6fe3d428a5bc');
  assert.equal(planToReturnTo(store), '/plan.html?run=6fe3d428a5bc');
  assert.equal(planToReturnTo(store), null);
});

test('goes nowhere else', () => {
  const others = [null, '', '//evil.test/plan.html?run=1', 'https://evil.test', '/#/runs'];
  others.push('/plan.html?run=1&next=//evil.test', 'javascript:alert(1)', '/plan.html');
  for (const value of others) assert.equal(planToReturnTo(memory(value)), null, String(value));
});
