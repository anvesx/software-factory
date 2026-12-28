/** Parses a card with a Facts section into a ticket. */
import type { Target, Ticket } from '#contracts/ports/work/ticket-source.ts';
import { WORK_TYPES } from '#contracts/ports/work/ticket-source.ts';
import type { People } from '../cards/card-parts.ts';
import { BadCard, requesterOf, statusOf } from '../cards/card-parts.ts';
import type { Card } from '../cards/cards.ts';
import { pathsIn } from '../client/paths.ts';
import { targetIn } from '../target/target.ts';
import { blockersIn } from './blockers.ts';
import type { FactName } from './facts.ts';
import { factsIn } from './facts.ts';

const CARD_ID = /^[A-Za-z0-9-]+$/;

export function parseFacts(card: Card, people: People): Ticket {
  const bad = (reason: string): never => {
    throw new BadCard(card.title, reason);
  };
  const text = (card.description ?? '').replaceAll('\r\n', '\n');
  const parts = text.split(/^## Facts$/m);
  if (parts.length !== 2) bad('it needs exactly one Facts section');
  const [body = '', list = ''] = parts;
  // The whole card is read: a line above the facts must not be dropped without a word.
  const target = targetIn(text, bad);
  const { values, stray } = factsIn(list);
  if (stray.length > 0) bad(`its Facts section has an unknown line: ${stray[0]}`);
  const fact = (name: FactName): string => {
    const [found, again] = values[name];
    if (again !== undefined) bad(`"${name}" is written twice`);
    return found || bad(`"${name}" is missing`);
  };
  const id = ticketIdFromTitle(card);
  return buildTicket({ card, id, body, fact, bad, people, target });
}

/** The ticket id from title for a Facts card. */
function ticketIdFromTitle(card: Card): string {
  return card.title.split(' ', 1)[0] ?? '';
}

type BuildTicketOptions = {
  card: Card;
  id: string;
  body: string;
  fact: (name: FactName) => string;
  bad: (reason: string) => never;
  people: People;
  target: Target;
};

function buildTicket(options: BuildTicketOptions): Ticket {
  const { card, id, body, fact, bad, people, target } = options;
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
    status: statusOf(card),
    blockedBy,
    allowedPaths,
    target,
  };
}
