/** Covers history, catalog fallback, overrun, and stages with nothing to time. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { TraceView } from '#contracts/api/trace.ts';
import { progress } from './progress.ts';

const at = '2026-01-01T00:00:00.000Z';
/** With no `typicalSeconds` the server sends no estimate, so the stage's own times are read. */
const view = (spent: number, typicalSeconds?: number) =>
  ({
    status: 'working',
    current: 'build',
    now: at,
    estimate: typicalSeconds ? { samples: 3, spentSeconds: spent, typicalSeconds } : null,
    stages: [{ id: 'build', tries: 2, seconds: spent, startedAt: at }],
  }) as unknown as TraceView;

test('history gives an unqualified time left', () => {
  assert.equal(progress(view(30, 120))?.text, '1:30 left');
});

test('without history the catalog time is labelled about', () => {
  assert.equal(progress(view(30))?.text, 'about 13:30 left');
  assert.equal(progress(view(0), 60)?.text, 'about 13:00 left');
});

test('an overrun counts up and never goes negative', () => {
  assert.equal(progress(view(150, 120))?.text, 'over by 0:30');
  assert.equal(progress(view(120, 120))?.text, 'over by 0:00');
  assert.equal(progress(view(-60, 120))?.value, 0);
  assert.equal(progress(view(500, 120))?.value, 95);
});

test('nothing is timed while a person or nobody is working', () => {
  assert.equal(progress({ ...view(1), status: 'waiting' }), null);
  assert.equal(progress({ ...view(1), current: 'watch' }), null);
});
