/** Turns one Pulse card into a ticket, using the `## Facts` list at the end of its description. */

import { type Ticket, WORK_TYPES } from '#contracts/ports/ticket-source.ts';
import { blockersIn } from './blockers.ts';
import type { Card } from './cards.ts';
import { type FactName, factsIn } from './facts.ts';
import { pathsIn } from './paths.ts';

export class BadCard extends Error {
  constructor(card: string, reason: string) {
    super(`Bad Pulse card "${card}": ${reason}`);
    this.name = 'BadCard';
  }
}

/** Pulse user ids and the email each person signs in to the factory with. */
export type People = Record<string, string>;

const STATUS = new Map<string, Ticket['status']>([
  ['NOT_STARTED', 'ready'],
  ['IN_PROGRESS', 'todo'],
  ['COMPLETED', 'closed'],
]);
const CARD_ID = /^[A-Za-z0-9-]+$/;

/** The ticket id a card carries at the start of its title. */
export const idOf = (card: Card) => card.title.split(' ', 1)[0] ?? '';

// An id from Pulse is not an email, so the factory refuses a person who is not in the list.
function requesterOf({ creator }: Card, people: People): string {
  if (!creator?.id) return 'an unknown Pulse user';
  const email = Object.hasOwn(people, creator.id) ? people[creator.id] : undefined;
  return email ?? `Pulse user ${creator.id}`;
}

export function parseCard(card: Card, people: People): Ticket {
  const bad = (reason: string): never => {
    throw new BadCard(card.title, reason);
  };
  const text = (card.description ?? '').replaceAll('\r\n', '\n');
  const [body = '', list, ...more] = text.split(/^## Facts$/m);
  if (list === undefined || more.length > 0) bad('it needs exactly one Facts section');
  const { values, stray } = factsIn(list ?? '');
  if (stray.length > 0) bad(`its Facts section has an unknown line: ${stray[0]}`);
  const fact = (name: FactName): string => {
    const [found, again] = values[name];
    if (again !== undefined) bad(`"${name}" is written twice`);
    return found || bad(`"${name}" is missing`);
  };

  const id = idOf(card);
  if (!CARD_ID.test(id)) bad('"Ticket id" may have only letters, digits and -');
  if (fact('Ticket id') !== `\`${id}\``) bad('"Ticket id" differs from the title');
  const kind = fact('Kind of work');
  const type = WORK_TYPES.find((each) => each === kind) ?? bad(`"Kind of work" is ${kind}`);
  const blockedBy =
    blockersIn(fact('Blocked by')) ??
    bad(
      '"Blocked by" is not "nothing" or a list like `V1-001, V1-002 Its title (done)`. Write the id alone when its title has a digit or starts in lower case',
    );
  if (blockedBy.some((each) => each.toLowerCase() === id.toLowerCase())) {
    bad('"Blocked by" names the card itself');
  }
  const allowedPaths =
    pathsIn(fact('May change only')) ?? bad('"May change only" is not only a list of `paths`');
  return {
    id,
    title: card.title.slice(id.length).trim(),
    body: body.trim(),
    type,
    requester: requesterOf(card, people),
    status: STATUS.get(card.status) ?? bad(`its status is ${card.status}`),
    blockedBy,
    allowedPaths,
  };
}
