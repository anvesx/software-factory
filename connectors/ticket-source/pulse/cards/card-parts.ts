/** Shared parts for both Facts and ordinary cards: idOf, BadCard, People, requesterOf, statusOf. */
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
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

export class BadCard extends Error {
  constructor(card: string, reason: string) {
    super(`Bad Pulse card "${card}": ${reason}`);
    this.name = 'BadCard';
  }
}

/** Pulse user ids and the email each person signs in to the factory with. */
export type People = Record<string, string>;

/** The requester email from people, or a pulse-prefixed name. */
export function requesterOf(card: Card, people: People): string {
  const creator = card.creator;
  if (!creator?.id) return 'an unknown Pulse user';
  const email = Object.hasOwn(people, creator.id) ? people[creator.id] : undefined;
  const name = 'name' in creator && typeof creator.name === 'string' ? creator.name : creator.id;
  return email ?? `pulse:${name}`;
}

/** Status from Pulse, with assigned IN_PROGRESS as ready. */
export function statusOf(card: Card): Ticket['status'] {
  const status = card.status;
  const hasAssignee = Boolean(card.assigneeId || (card.assignees && card.assignees.length > 0));
  if (status === 'NOT_STARTED') return 'ready';
  if (status === 'IN_PROGRESS') return hasAssignee ? 'ready' : 'todo';
  if (status === 'COMPLETED') return 'closed';
  throw new BadCard(card.title, `its status is ${status}`);
}
