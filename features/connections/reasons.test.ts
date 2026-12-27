/** The address bar brings people here, so each refusal is read by a person, on a page of its own. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { openState } from './state.ts';

const NOW = new Date('2026-01-01T00:00:00Z');
const state = { kind: 'sign-in', userId: 'ann', verifier: 'v', expires: NOW.getTime() + 1 };
const ann = { kind: 'sign-in', userId: 'ann' } as const;

function open(held: object, now = NOW) {
  return openState(vaultHolding({ ...state, ...held }), 'sealed', ann, now);
}

function vaultHolding(state: object) {
  return { seal: async () => 'sealed', open: async () => JSON.stringify(state) };
}

test('an expired visit to GitHub says so and what to do', async () => {
  await assert.rejects(open({ expires: NOW.getTime() }), /took too long.*Connect GitHub again\.$/);
});

test('a visit started by someone else says so and what to do', async () => {
  const words = /not start.*Connect GitHub again\.$/;
  await assert.rejects(open({ userId: 'bob' }), words);
  await assert.rejects(open({ kind: 'app-form' }), words);
  const broken = { seal: async () => '', open: async () => 'not json' };
  await assert.rejects(openState(broken, 'x', ann, NOW), words);
});
