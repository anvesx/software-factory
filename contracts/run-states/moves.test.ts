import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canMove, nextState } from './moves.ts';
import { RUN_STATES, SIDE_EXITS } from './states.ts';

test('a run walks all sixteen states in order and stops at closed', () => {
  assert.equal(RUN_STATES.length, 16);
  for (const [i, state] of RUN_STATES.entries()) {
    assert.equal(nextState(state), RUN_STATES[i + 1] ?? null);
  }
});

test('no state can be skipped', () => {
  assert.equal(canMove('received', 'checked', null), false);
  assert.equal(canMove('specified', 'building', null), false, 'approval cannot be jumped');
  assert.equal(canMove('building', 'pr-open', null), false, 'verification cannot be jumped');
});

test('a failed check goes back to building, never to the start', () => {
  assert.equal(canMove('verifying', 'building', null), true);
  assert.equal(canMove('verifying', 'received', null), false);
});

test('a side exit returns only to the state it left', () => {
  assert.equal(canMove('needs-input', 'checked', 'checked'), true);
  assert.equal(canMove('needs-input', 'building', 'checked'), false);
  assert.equal(canMove('paused', 'approved', null), false);
});

test('final states never move again', () => {
  for (const final of ['closed', 'failed', 'cancelled'] as const) {
    for (const to of [...RUN_STATES, ...SIDE_EXITS]) {
      assert.equal(canMove(final, to, 'building'), false, `${final} to ${to}`);
    }
  }
});
