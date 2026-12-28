/** Shared helpers for clean-lists tests. */
import assert from 'node:assert/strict';
import { BadCard, parseCard } from '../cards/parse-card.ts';
import { card } from '../fake-card.ts';

export function refused(facts: Record<string, string>, fact: string) {
  assert.throws(
    () => parseFacts(facts),
    (error: unknown) =>
      error instanceof BadCard && error.message.includes('A-1') && error.message.includes(fact),
  );
}

export function parseFacts(facts: Record<string, string>, id = 'A-1') {
  return parseCard(card(id, facts) as never, {});
}
