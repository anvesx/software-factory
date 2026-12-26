/** Turns one Pulse card into a ticket, using the `## Facts` list at the end of its description. */
import { type Ticket, WORK_TYPES } from '#contracts/ports/ticket-source.ts';
import type { Card } from './cards.ts';

export class BadCard extends Error {
  constructor(card: string, reason: string) {
    super(`Bad Pulse card "${card}": ${reason}`);
    this.name = 'BadCard';
  }
}

/** Pulse user ids and the email each person signs in to the factory with. */
export type People = Record<string, string>;

const STATUS = { NOT_STARTED: 'ready', IN_PROGRESS: 'todo', COMPLETED: 'closed' } as const;
const FACT = /^- \*\*(.+?):\*\* *(.*)$/gm;
const TICKET_ID = /\b[A-Z][A-Z0-9]*-\d+\b/g;
// Each part between slashes has a character other than a dot, so no path can climb out.
const PATH = /^(?:\.*[\w@-][\w@.-]*\/)*\.*[\w@-][\w@.-]*\/?$/;

/** The ticket id a card carries at the start of its title. */
export const idOf = (card: Card) => card.title.split(' ', 1)[0] ?? '';

// An id from Pulse is not an email, so the factory refuses a person who is not in the list.
function requesterOf({ creator }: Card, people: People): string {
  if (!creator) return 'an unknown Pulse user';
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
  const facts = [...(list ?? '').matchAll(FACT)];
  const fact = (name: string): string => {
    const [found, again] = facts.filter((each) => each[1] === name);
    if (again) bad(`"${name}" is written twice`);
    return found?.[2] || bad(`"${name}" is missing`);
  };

  const id = idOf(card);
  if (fact('Ticket id') !== `\`${id}\``) bad('"Ticket id" differs from the title');
  const kind = fact('Kind of work');
  const type = WORK_TYPES.find((each) => each === kind) ?? bad(`"Kind of work" is ${kind}`);
  const blockers = fact('Blocked by');
  const blockedBy: string[] = blockers.match(TICKET_ID) ?? [];
  if (blockedBy.length === 0 && blockers !== 'nothing') bad('"Blocked by" names no ticket');
  if (blockedBy.includes(id)) bad('"Blocked by" names the card itself');
  const allowedPaths = [...fact('May change only').matchAll(/`([^`]*)`/g)].map((each) => each[1]);
  if (allowedPaths.length === 0) bad('"May change only" names no path');
  if (!allowedPaths.every((each) => PATH.test(each ?? ''))) bad('"May change only" has a bad path');
  return {
    id,
    title: card.title.slice(id.length).trim(),
    body: body.trim(),
    type,
    requester: requesterOf(card, people),
    status: STATUS[card.status],
    blockedBy,
    allowedPaths: allowedPaths as string[],
  };
}
