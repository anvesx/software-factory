/** Tests for the stripe-key rule: live keys must be found, test keys and short keys must not. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localRules } from './local-rules.ts';

const check = (text: string) => localRules().check(text);
const fake = (...pieces: string[]) => pieces.join('');

// Build keys from parts so no file holds a whole one.
const liveSkKey = fake('sk_live_', 'a1B2c3D4e5f6g7H8i9j0k1l2'); // 24 chars after _live_
const liveRkKey = fake('rk_live_', 'z9Y8x7W6v5U4t3S2r1Q0p9O8'); // 24 chars after _live_
const testSkKey = fake('sk_test_', 'a1B2c3D4e5f6g7H8i9j0k1l2'); // test key, not live
const shortKey = fake('sk_live_', 'a1B2c3D4e5f6g7H8i9j0k1l'); // 23 chars after _live_

test('stripe-key rule exists and finds a live sk_live_ key', async () => {
  const found = await check(`Payment key: ${liveSkKey} for production.`);
  assert.deepEqual(
    found.map((finding) => finding.rule),
    ['stripe-key'],
  );
});

test('stripe-key rule finds a live rk_live_ key', async () => {
  const found = await check(`Restricted key: ${liveRkKey} for production.`);
  assert.deepEqual(
    found.map((finding) => finding.rule),
    ['stripe-key'],
  );
});

test('a full Stripe key never shows in an excerpt', async () => {
  const [finding] = await check(liveSkKey);
  assert.equal(finding?.excerpt, `${liveSkKey.slice(0, 4)}...`);
  assert.ok(!finding?.excerpt.includes(liveSkKey.slice(8)), 'excerpt must not contain key body');
});

test('a test key is not matched', async () => {
  const found = await check(`Test key: ${testSkKey} for development.`);
  assert.deepEqual(found, []);
});

test('a key with only 23 characters after _live_ is not matched', async () => {
  const found = await check(`Short key: ${shortKey} is too short.`);
  assert.deepEqual(found, []);
});

test('a key glued to a letter is not matched (word boundary)', async () => {
  const glued = fake('xsk_live_', 'a1B2c3D4e5f6g7H8i9j0k1l2');
  const found = await check(`Glued: ${glued} should not match.`);
  assert.deepEqual(found, []);
});

test('a key glued to a digit is not matched (word boundary)', async () => {
  const glued = fake('9sk_live_', 'a1B2c3D4e5f6g7H8i9j0k1l2');
  const found = await check(`Glued: ${glued} should not match.`);
  assert.deepEqual(found, []);
});

test('a key glued to an underscore is not matched (word boundary)', async () => {
  const glued = fake('_sk_live_', 'a1B2c3D4e5f6g7H8i9j0k1l2');
  const found = await check(`Glued: ${glued} should not match.`);
  assert.deepEqual(found, []);
});
