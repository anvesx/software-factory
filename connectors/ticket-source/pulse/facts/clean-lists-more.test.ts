/** More tests for clean lists - second lines, id matching, and ticket id format. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadCard, parseCard } from '../cards/parse-card.ts';
import { card } from '../fake-card.ts';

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
