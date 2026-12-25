import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprint } from './fingerprint.ts';

test('key order does not change the fingerprint, at any depth', () => {
  assert.equal(fingerprint({ a: 1, b: { c: 2, d: 3 } }), fingerprint({ b: { d: 3, c: 2 }, a: 1 }));
});

test('list order and every value do change it', () => {
  const original = fingerprint({ paths: ['a', 'b'] });
  assert.notEqual(original, fingerprint({ paths: ['b', 'a'] }));
  assert.notEqual(original, fingerprint({ paths: ['a', 'b '] }));
});
