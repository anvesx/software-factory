/** Proves a fact is read whole and only as a clean list, so nothing is widened or dropped. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadCard, parseCard } from '../cards/parse-card.ts';
import { card } from '../fake-pulse.ts';

test('allowed paths are only a clean list of backticked paths', () => {
  for (const value of [
    '`docs/a.md`. Do not touch `services`',
    '`src` but not `src/secret`',
    '`src`, but not the secrets folder',
    '`src` (never its tests)',
    '`src`,',
    '`src`\n  - not `services`',
  ]) {
    refused({ 'May change only': value }, 'May change only');
  }
  const facts = { 'May change only': '`a`, `b/c` and `d`,\n  `e`, and `f`.  ' };
  assert.deepEqual(parseFacts(facts).allowedPaths, ['a', 'b/c', 'd', 'e', 'f']);
});

test('blockers on wrapped lines and sub-bullets are all read', () => {
  for (const value of [
    'A-2,\n  A-3',
    'A-2\nand A-3',
    '\n  - A-2\n  - A-3',
    'A-2\n\n  - A-3',
    'A-2 and A-3.  ',
  ]) {
    assert.deepEqual(parseFacts({ 'Blocked by': value }).blockedBy, ['A-2', 'A-3'], value);
  }
  assert.deepEqual(parseFacts({ 'Blocked by': 'a-2' }).blockedBy, ['a-2']);
  assert.deepEqual(parseFacts({ 'Blocked by': 'Nothing. ' }).blockedBy, []);
});

test('anything but a clean list of ids or "nothing" is refused', () => {
  for (const value of [
    'V1-001 and the login card',
    'the UTF-8 work',
    'nothing\n  - A-2',
    'nothing\n- A-2',
    'nothing\n\nA-2 too',
    'A-2 Its title',
    'a-1',
  ]) {
    refused({ 'Blocked by': value }, 'Blocked by');
  }
});

test('a second line for a fact is refused in any bullet form', () => {
  for (const line of [
    '* **Blocked by:** A-2',
    '- Blocked by: A-2',
    '+ **blocked by**: A-2',
    '  1. Blocked by : A-2',
    '## More\n\nBlocked by: A-2',
  ]) {
    refused({ 'Blocked by': `nothing\n${line}` }, 'Blocked by');
  }
});

test('an id that only starts like the card is another card', () => {
  assert.deepEqual(parseFacts({ 'Blocked by': 'T-10' }, 'T-1').blockedBy, ['T-10']);
  assert.deepEqual(parseFacts({ 'Blocked by': 'T-1' }, 'T-10').blockedBy, ['T-1']);
});

test('a ticket id has only letters, digits and dashes', () => {
  for (const id of ['A/1', 'A.1', '..', 'A_1']) {
    assert.throws(() => parseFacts({}, id), /Ticket id/);
  }
});

function refused(facts: Record<string, string>, fact: string) {
  assert.throws(
    () => parseFacts(facts),
    (error: unknown) =>
      error instanceof BadCard && error.message.includes('A-1') && error.message.includes(fact),
  );
}

function parseFacts(facts: Record<string, string>, id = 'A-1') {
  return parseCard(card(id, facts) as never, {});
}
