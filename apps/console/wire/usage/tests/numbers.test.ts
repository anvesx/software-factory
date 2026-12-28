/** Money, counts and times are written so that nothing unknown or small reads as zero. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cost, duration, money, tokens } from '../views/numbers.ts';
import { spent } from './fixtures.ts';

test('money has 2 decimals from one dollar, 4 below, and is never shown as nothing', () => {
  assert.equal(money(1_000_000), '$1.00');
  assert.equal(money(1_234_567_890), '$1,234.57');
  assert.equal(money(999_000), '$0.9990');
  assert.equal(money(800), '$0.0008');
  assert.equal(money(3), 'under $0.0001');
  assert.equal(money(null), 'Not known yet');
});

test('a part that was never settled is marked about', () => {
  assert.equal(cost(spent({ estimatedMicros: 1 })), 'about $2.50');
  assert.equal(cost(spent()), '$2.50');
});

test('tokens have thousands separators, and say when some were never reported', () => {
  assert.equal(tokens(1_234_567, spent()), '1,234,567');
  assert.equal(tokens(12, spent({ callsWithoutTokens: 1 })), 'at least 12');
  assert.equal(tokens(0, spent({ callsWithoutTokens: 1 })), 'Not known yet');
});

test('times are short, and an unknown one says so', () => {
  assert.equal(duration(null), 'Not known yet');
  assert.equal(duration(400), 'under 1 s');
  assert.equal(duration(185_000), '3 min 5 s');
  assert.equal(duration(7_440_000), '2 h 4 min');
});
