/** Finds the one card that has a ticket id. Two cards with the same id are an error, never a guess. */
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';
import { idOf } from './card-id.ts';
import { BadCard } from './card-parts.ts';
import type { Card } from './cards.ts';

export function findCard(id: string, cards: Card[]): Card {
  const [card, ...more] = cards.filter((each) => idOf(each) === id);
  if (!card) throw new TicketNotFound(id);
  if (more.length > 0) throw new BadCard(id, `${more.length + 1} cards have this ticket id`);
  return card;
}
