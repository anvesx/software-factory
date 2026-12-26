/** Generates the ticket id for a card: from Facts section, title prefix, or Pulse id. */
import type { Card } from './cards.ts';

const TICKET_ID = /^[A-Z][A-Z0-9]*-\d+$/;

/** The ticket id for a card, used everywhere an id is needed. */
export function idOf(card: Card): string {
  const text = (card.description ?? '').replaceAll('\r\n', '\n');
  const hasFacts = /^## Facts$/m.test(text);
  if (hasFacts) {
    return card.title.split(' ', 1)[0] ?? '';
  }
  const first = card.title.split(' ', 1)[0] ?? '';
  if (TICKET_ID.test(first)) return first;
  return `P-${card.id.slice(0, 8)}`;
}
