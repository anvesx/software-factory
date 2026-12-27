/** The assignedTo implementation: returns open cards assigned to a person. */
import type { AssignedCard } from '#contracts/ports/work/assignments.ts';
import { idOf } from '../cards/card-id.ts';
import { BadCard } from '../cards/card-parts.ts';
import type { Card } from '../cards/cards.ts';
import type { People } from '../cards/parse-card.ts';
import { parseCard } from '../cards/parse-card.ts';

/** Returns open cards for a person, with problems for duplicates or unreadable cards. */
export function assignedTo(
  cards: Card[],
  personId: string,
  people: People,
  tell: (line: string) => void,
): (AssignedCard & { problem: string | null })[] {
  return cards
    .filter((card) => isAssignedTo(card, personId) && card.status !== 'COMPLETED')
    .map((card) => {
      const id = idOf(card);
      try {
        parseCard(card, people);
      } catch (error) {
        if (error instanceof BadCard) {
          tell(error.message);
          return { ticketId: id, title: card.title, problem: error.message };
        }
        throw error;
      }
      // Check if there are duplicates
      const duplicates = cards.filter((c) => idOf(c) === id);
      if (duplicates.length > 1) {
        const msg = `${duplicates.length} cards have this ticket id`;
        tell(`Bad Pulse card "${card.title}": ${msg}`);
        return { ticketId: id, title: card.title, problem: msg };
      }
      return { ticketId: id, title: card.title, problem: null };
    });
}

function isAssignedTo(card: Card, personId: string): boolean {
  if (card.assigneeId === personId) return true;
  if (card.assignees?.some((a) => a.id === personId)) return true;
  return false;
}
