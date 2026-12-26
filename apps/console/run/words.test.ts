// Backfill tests for span and ago in words.ts

import assert from 'node:assert/strict';
import test from 'node:test';
import { ago, span } from './words.ts';

test('span: 59 seconds gives [59, "s"]', () => {
  assert.deepEqual(span(59), [59, 's']);
});

test('span: 60 seconds gives [1, "min"]', () => {
  assert.deepEqual(span(60), [1, 'min']);
});

test('span: 3599 seconds gives [59, "min"]', () => {
  assert.deepEqual(span(3599), [59, 'min']);
});

test('span: 3600 seconds gives [1, "h"]', () => {
  assert.deepEqual(span(3600), [1, 'h']);
});

test('span: 86399 seconds gives [23, "h"]', () => {
  assert.deepEqual(span(86399), [23, 'h']);
});

test('span: 86400 seconds gives [1, "d"]', () => {
  assert.deepEqual(span(86400), [1, 'd']);
});

test('span: negative number gives [0, "s"]', () => {
  assert.deepEqual(span(-5), [0, 's']);
});

test('ago: unparseable date returns "time unknown"', () => {
  const now = new Date('2026-01-01T10:01:30Z');
  assert.strictEqual(ago('not a date', now), 'time unknown');
});

test('ago: 90 seconds before now returns "1 min ago"', () => {
  const now = new Date('2026-01-01T10:01:30Z');
  const past = '2026-01-01T10:00:00Z';
  assert.strictEqual(ago(past, now), '1 min ago');
});
