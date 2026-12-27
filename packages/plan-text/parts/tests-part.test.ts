/** The part of the plan text about tests, when there is only one kind of test. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planText } from '../plan-text.ts';

const PLAN = {
  ...{ ticketId: 'V1-900', title: 'Wave', goal: 'Wave', cause: 'No wave', outOfScope: [] },
  plan: { summary: 'Add wave', steps: ['Write it'], paths: ['greet.mjs'] },
};

test('hidden tests alone are still counted', () => {
  const text = planText({ ...PLAN, visible: [], hiddenCount: 2 });
  assert.match(text, /## Tests that must pass\n\n2 more test files stay hidden/);
});

test('without hidden tests, nothing is said about them', () => {
  const visible = [{ path: 'wave.test.mjs', content: 'waves\n' }];
  const text = planText({ ...PLAN, visible, hiddenCount: 0 });
  assert.match(text, /## Tests that must pass\n\n### `wave.test.mjs`/);
  assert.doesNotMatch(text, /hidden/);
});
