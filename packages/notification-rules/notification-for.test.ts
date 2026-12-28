/** Covers every state and wait transition that creates a notification. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { notificationFor } from './notification-for.ts';

test('waits notify their matching audience only when newly entered', () => {
  const base = sampleRun();
  assert.deepEqual(notificationFor(base, { ...base, waitingFor: 'plan-approval' }), {
    kind: 'plan-approval',
    audience: 'approvers',
  });
  assert.deepEqual(notificationFor(base, { ...base, waitingFor: 'merge-approval' }), {
    kind: 'merge-approval',
    audience: 'merge-approvers',
  });
  assert.equal(notificationFor(base, { ...base, waitingFor: null }), null);
});

test('state changes notify the owner for the four supported states', () => {
  const base = sampleRun();
  const cases = [
    ['needs-input', 'question'],
    ['paused', 'paused'],
    ['failed', 'failed'],
    ['closed', 'done'],
  ] as const;
  for (const [state, kind] of cases) {
    assert.deepEqual(notificationFor(base, { ...base, state }), { kind, audience: 'owner' });
  }
  assert.equal(notificationFor({ ...base, state: 'paused' }, { ...base, state: 'paused' }), null);
});
