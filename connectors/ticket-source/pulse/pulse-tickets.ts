/** Reads tickets from one Pulse project. Writes a comment, with or without a file, and the done status. */

import type { AssignmentFeed } from '#contracts/ports/work/assignments.ts';
import type { Ticket, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { assignedTo } from './assigned/assigned.ts';
import { board } from './cards/board.ts';
import { idOf } from './cards/card-id.ts';
import type { People } from './cards/card-parts.ts';
import { BadCard } from './cards/card-parts.ts';
import type { Card } from './cards/cards.ts';
import { findCard } from './cards/find-card.ts';
import { parseCard } from './cards/parse-card.ts';
import { pulseApi } from './client/api.ts';
import { sendComment } from './comments/comment-file.ts';

export { BadCard } from './cards/card-parts.ts';
export { PulseFailed } from './client/api.ts';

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

  /** One card nobody can read must not hide the others, or stop every run. */
  function readable(id: string, cards: Card[]): Ticket[] {
    try {
      return [parseCard(findCard(id, cards), people)];
    } catch (error) {
      if (error instanceof BadCard) {
        tell(error.message);
        return [];
      }
      throw error;
    }
  }

  /** Finds the card, writes to it, and drops the kept cards because they are now old. */
  async function write(id: string, send: (cardPath: string) => Promise<unknown>): Promise<void> {
    const card = findCard(id, await kept.recent());
    await send(`/api/tasks/${encodeURIComponent(card.id)}`);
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
    get: async (id) => parseCard(findCard(id, await kept.fresh()), people),
    comment: (id, author, text, file) =>
      write(id, (card) => sendComment(api, options.fetch, card, `${author}: ${text}`, file)),
    close: (id) => write(id, (card) => api('PATCH', card, { status: 'COMPLETED' })),
    async assignedTo(personId) {
      const cards = await kept.fresh();
      return assignedTo(cards, personId, people, tell);
    },
  };
}
