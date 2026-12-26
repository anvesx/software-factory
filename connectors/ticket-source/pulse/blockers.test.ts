/** Proves the wording real cards use is read, and that an unclear blocker is never dropped. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blockersIn } from './blockers.ts';

test('blockers are read as the real board writes them', () => {
  const cases: [string, string[]][] = [
    ['V1-055 Read tickets from Pulse (done)', ['V1-055']],
    ['V1-001 (project setup, done), V1-002 (project setup, done)', ['V1-001', 'V1-002']],
    ['V1-072 Show what can start first (done), V1-074 Use the files (open)', ['V1-072', 'V1-074']],
    [
      "V1-008 Sign approvals and results (done), V1-009 Obey the repo's lint, too (done)",
      ['V1-008', 'V1-009'],
    ],
    ['V1-001, V1-002 Read tickets (done) and V1-003.', ['V1-001', 'V1-002', 'V1-003']],
  ];
  for (const [value, ids] of cases) assert.deepEqual(blockersIn(value), ids, value);
});

test('a line that could hide a blocker is refused', () => {
  for (const value of [
    'V1-001 Read tickets',
    'V1-001 Read tickets, V1-002 Write them (done)',
    'V1-001 through V1-005 (done)',
    'V1-001 (done) V1-002 (done)',
    'V1-001 (done, V1-002',
    'V1-001 (done), the login card',
    'V1-001 (maybe)',
    'V1-001 and V1\u2011002 (done)',
    'V1-001 also V1\u2013002 (done)',
    'V1-001 and 002 (done)',
    'V1-001 Add OAuth2 sign-in (done)',
    'V1-001 npm audit (done)',
    'V1-001 Also V1-002a (done)',
    'V1-001 (needs V1-002, done)',
    'V1-001 and the login card (done)',
    'nothing, V1-001',
    'V1-001,',
    '',
  ]) {
    assert.equal(blockersIn(value), undefined, value);
  }
});
