/** Covers the sentence a turned-away person reads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { deniedText } from './denied.ts';

test('each cause has its own sentence, and an unknown one the general sentence', () => {
  const known = ['expired', 'refused', 'disabled', 'conflict'].map(deniedText);
  assert.equal(new Set([...known, deniedText('other')]).size, 5);
  for (const odd of ['<b>hi</b>', 'constructor', '__proto__', '']) {
    assert.equal(deniedText(odd), deniedText('other'));
  }
});

test('a person who was not turned away reads nothing', () => assert.equal(deniedText(null), null));
