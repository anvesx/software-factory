/** Parses an ordinary card (no Facts section) into a ticket. */
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import type { People } from '../cards/card-parts.ts';
import { BadCard, idOf, requesterOf, statusOf } from '../cards/card-parts.ts';
import type { Card } from '../cards/cards.ts';
import { targetIn } from '../target/target.ts';

const BUG_OR_FIX = /\b(bug|fix)\b/i;

/** Parses a card without Facts into a ticket with generated id and type. */
export function parseOrdinary(card: Card, people: People): Ticket {
  const bad: (reason: string) => never = (reason) => {
    throw new BadCard(card.title, reason);
  };
  const text = card.description?.trim();
  if (!text) {
    bad('This card has no description, so there is nothing to build from.');
  }
  const id = idOf(card);
  const first = card.title.split(' ', 1)[0] ?? '';
  const title =
    id === first && first.match(/^[A-Z][A-Z0-9]*-\d+$/)
      ? card.title.slice(id.length).trim()
      : card.title;
  return {
    id,
    title,
    body: text,
    type: typeOf(card),
    requester: requesterOf(card, people),
    status: statusOf(card),
    blockedBy: [],
    allowedPaths: ['**'],
    target: targetIn(text, bad),
  };
}

/** Type is bug-fix when tag or title says bug or fix as a whole word. */
function typeOf(card: Card): Ticket['type'] {
  const tags = card.tags;
  if (Array.isArray(tags) && hasBugOrFix(tags)) return 'bug-fix';
  if (BUG_OR_FIX.test(card.title)) return 'bug-fix';
  return 'small-feature';
}

function hasBugOrFix(tags: (string | { name?: string })[]): boolean {
  for (const tag of tags) {
    const name = typeof tag === 'string' ? tag : tag?.name;
    if (typeof name === 'string' && BUG_OR_FIX.test(name)) return true;
  }
  return false;
}
