/** Parses a Pulse card into a ticket. Chooses between Facts and ordinary cards. */
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { parseFacts } from '../facts/facts-card.ts';
import { parseOrdinary } from '../ordinary/ordinary-card.ts';
import type { People } from './card-parts.ts';
import { BadCard } from './card-parts.ts';
import type { Card } from './cards.ts';

export type { People };
export { BadCard };

/** Parses a card: Facts section -> Facts card; no Facts -> ordinary card; >1 Facts -> refused. */
export function parseCard(card: Card, people: People): Ticket {
  const text = (card.description ?? '').replaceAll('\r\n', '\n');
  const parts = text.split(/^## Facts$/m);
  if (parts.length === 1) return parseOrdinary(card, people);
  if (parts.length > 2) {
    throw new BadCard(card.title, 'it needs exactly one Facts section');
  }
  return parseFacts(card, people);
}
