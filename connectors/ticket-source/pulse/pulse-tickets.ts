/** Reads tickets from one Pulse project. Writes only a comment and the done status. */

import type { AssignmentFeed } from '#contracts/ports/assignments.ts';
import { type Ticket, TicketNotFound, type TicketSource } from '#contracts/ports/ticket-source.ts';
import { pulseApi } from './api.ts';
import { assignedTo } from './assigned.ts';
import { board } from './board.ts';
import { idOf } from './card-id.ts';
import { BadCard, type People } from './card-parts.ts';
import type { Card } from './cards.ts';
import { parseCard } from './parse-card.ts';

export { PulseFailed } from './api.ts';
export { BadCard } from './card-parts.ts';

export type PulseOptions = { url: string; token: string; projectId: string; people: People };

type Deps = PulseOptions & {
  now: () => number;
  log?: (line: string) => void;
  fetch?: typeof globalThis.fetch;
};

export function pulseTickets(options: Deps): TicketSource & AssignmentFeed {
  const { projectId, people, now, log = console.error } = options;
  const api = pulseApi(options);
  const kept = board(api, projectId, now);
  const told = new Set<string>();

  function tell(line: string): void {
    if (!told.has(line)) log(line.replaceAll(options.token, '***'));
    told.add(line);
  }

  function find(id: string, cards: Card[]): Card {
    const [card, ...more] = cards.filter((each) => idOf(each) === id);
    if (!card) throw new TicketNotFound(id);
    if (more.length > 0) throw new BadCard(id, `${more.length + 1} cards have this ticket id`);
    return card;
  }

  /** One card nobody can read must not hide the others, or stop every run. */
  function readable(id: string, cards: Card[]): Ticket[] {
    try {
      return [parseCard(find(id, cards), people)];
    } catch (error) {
      if (error instanceof BadCard) {
        tell(error.message);
        return [];
      }
      throw error;
    }
  }

  async function write(method: string, id: string, rest: string, body: unknown): Promise<void> {
    const card = find(id, await kept.recent());
    await api(method, `/api/tasks/${encodeURIComponent(card.id)}${rest}`, body);
    kept.forget();
  }

  return {
    async list() {
      const cards = await kept.recent();
      const ids = [...new Set(cards.map(idOf))].sort();
      const tickets = ids.flatMap((id) => readable(id, cards));
      if (tickets.length === 0) {
        tell(`Pulse project ${projectId} has no readable card. Check PULSE_PROJECT.`);
      }
      return tickets;
    },
    // A run starts and moves on this answer, so it is never a kept one.
    get: async (id) => parseCard(find(id, await kept.fresh()), people),
    comment: (id, author, text) => write('POST', id, '/comments', { body: `${author}: ${text}` }),
    close: (id) => write('PATCH', id, '', { status: 'COMPLETED' }),
    async assignedTo(personId) {
      const cards = await kept.fresh();
      return assignedTo(cards, personId, people, tell);
    },
  };
}
