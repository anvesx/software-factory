/** Checks that Pulse sent cards in the shape we read. Its API has no version, so it can change. */
import { PulseFailed } from './api.ts';

/** Only the fields the connector reads. */
export type Card = {
  id: string;
  title: string;
  description: string | null;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  creator: { id: string } | null;
};

/** Pulse stops at this many cards and does not say that it left some out. */
const PULSE_LIMIT = 2000;
const STATUSES: unknown[] = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];

function isCard(value: unknown): value is Card {
  const card = value as Partial<Card> | null;
  return (
    typeof card?.id === 'string' &&
    typeof card.title === 'string' &&
    (card.description === null || typeof card.description === 'string') &&
    STATUSES.includes(card.status) &&
    (card.creator === null || typeof card.creator?.id === 'string')
  );
}

export function cardsIn(answer: unknown, path: string): Card[] {
  const items = (answer as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) throw new PulseFailed(200, path, 'the answer has no list of cards');
  if (items.length >= PULSE_LIMIT) {
    throw new PulseFailed(
      200,
      path,
      `Pulse sends at most ${PULSE_LIMIT} cards, so some may be missing`,
    );
  }
  if (!items.every(isCard)) {
    throw new PulseFailed(200, path, 'a card is not in the expected shape');
  }
  return items;
}
