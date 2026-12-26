/** Turns one Pulse card into a ticket, using the `## Facts` list at the end of its description. */
import { type Ticket, WORK_TYPES } from '#contracts/ports/ticket-source.ts';
import type { Card } from './cards.ts';
import { type FactName, factsIn } from './facts.ts';

export class BadCard extends Error {
  constructor(card: string, reason: string) {
    super(`Bad Pulse card "${card}": ${reason}`);
    this.name = 'BadCard';
  }
}

/** Pulse user ids and the email each person signs in to the factory with. */
export type People = Record<string, string>;

const STATUS = { NOT_STARTED: 'ready', IN_PROGRESS: 'todo', COMPLETED: 'closed' } as const;
const CARD_ID = /^[A-Za-z0-9-]+$/;
const BLOCKER = /^([A-Za-z][A-Za-z0-9]*-\d+)$/;
// Each part between slashes has a character other than a dot, so no path can climb out.
const PATH = /^`((?:\.*[\w@-][\w@.-]*\/)*\.*[\w@-][\w@.-]*\/?)`$/;
const SEPARATOR = /\s*,\s*(?:and\s+)?|\s+and\s+/;

/** The ticket id a card carries at the start of its title. */
export const idOf = (card: Card) => card.title.split(' ', 1)[0] ?? '';

// An id from Pulse is not an email, so the factory refuses a person who is not in the list.
function requesterOf({ creator }: Card, people: People): string {
  if (!creator) return 'an unknown Pulse user';
  const email = Object.hasOwn(people, creator.id) ? people[creator.id] : undefined;
  return email ?? `Pulse user ${creator.id}`;
}

/** The items of a list and nothing else, since other words could take back what is listed. */
function listIn(value: string, item: RegExp): string[] | undefined {
  const parts = value.replace(/\s*\.\s*$/, '').split(SEPARATOR);
  const items = parts.map((part) => part.match(item)?.[1]);
  return items.every((each) => each !== undefined) ? items : undefined;
}

export function parseCard(card: Card, people: People): Ticket {
  const bad = (reason: string): never => {
    throw new BadCard(card.title, reason);
  };
  const text = (card.description ?? '').replaceAll('\r\n', '\n');
  const [body = '', list, ...more] = text.split(/^## Facts$/m);
  if (list === undefined || more.length > 0) bad('it needs exactly one Facts section');
  const facts = factsIn(list ?? '');
  const fact = (name: FactName): string => {
    const [found, again] = facts[name];
    if (again !== undefined) bad(`"${name}" is written twice`);
    return found || bad(`"${name}" is missing`);
  };

  const id = idOf(card);
  if (!CARD_ID.test(id)) bad('"Ticket id" may have only letters, digits and -');
  if (fact('Ticket id') !== `\`${id}\``) bad('"Ticket id" differs from the title');
  const kind = fact('Kind of work');
  const type = WORK_TYPES.find((each) => each === kind) ?? bad(`"Kind of work" is ${kind}`);
  const blockers = fact('Blocked by');
  const blockedBy = /^nothing\s*\.?$/i.test(blockers)
    ? []
    : (listIn(blockers, BLOCKER) ?? bad('"Blocked by" is not a list of ticket ids or "nothing"'));
  if (blockedBy.some((each) => each.toLowerCase() === id.toLowerCase())) {
    bad('"Blocked by" names the card itself');
  }
  const allowedPaths =
    listIn(fact('May change only'), PATH) ?? bad('"May change only" is not only a list of `paths`');
  return {
    id,
    title: card.title.slice(id.length).trim(),
    body: body.trim(),
    type,
    requester: requesterOf(card, people),
    status: STATUS[card.status],
    blockedBy,
    allowedPaths,
  };
}
