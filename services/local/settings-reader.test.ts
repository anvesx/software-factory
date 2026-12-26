/** Tests that Settings.workers has a reader field for the check, diagnose and plan steps. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settings } from './settings.ts';

test('Settings.workers has a reader set to sonnet', () => {
  const { workers } = settings();
  assert.equal(workers.reader, 'sonnet', 'settings.workers.reader must be sonnet');
});
