/** Reads tickets from one Pulse project. Writes only a comment and the done status. */
import { TicketNotFound, type TicketSource } from '#contracts/ports/ticket-source.ts';
import { pulseApi } from './api.ts';
import { type Card, cardsIn } from './cards.ts';
import { BadCard, idOf, type People, parseCard } from './parse-card.ts';

export { PulseFailed } from './api.ts';
export { BadCard } from './parse-card.ts';

export type PulseOptions = { url: string; token: string; projectId: string; people: People };

// The console asks every few seconds, once for each run, and Pulse sends the whole board each time.
const KEEP_MS = 5_000;

export function pulseTickets(options: PulseOptions & { now: () => number }): TicketSource {
  const { projectId, people, now } = options;
  const api = pulseApi(options);
  let kept: { at: number; cards: Promise<Card[]> } | undefined;

  function board(): Promise<Card[]> {
    if (kept && now() - kept.at < KEEP_MS) return kept.cards;
    const path = `/api/tasks?projectId=${encodeURIComponent(projectId)}`;
    const asked = { at: now(), cards: api('GET', path).then((answer) => cardsIn(answer, path)) };
    kept = asked;
    asked.cards.catch(() => {
      if (kept === asked) kept = undefined;
    });
    return asked.cards;
  }

  async function find(id: string): Promise<Card> {
    const [card, ...more] = (await board()).filter((each) => idOf(each) === id);
    if (!card) throw new TicketNotFound(id);
    if (more.length > 0) throw new BadCard(id, `${more.length + 1} cards have this ticket id`);
    return card;
  }

  async function write(method: string, id: string, rest: string, body: unknown): Promise<void> {
    const card = await find(id);
    await api(method, `/api/tasks/${encodeURIComponent(card.id)}${rest}`, body);
    kept = undefined;
  }

  return {
    async list() {
      const ids = (await board()).map(idOf).sort();
      const cards = await Promise.all(ids.map(find));
      return cards.map((card) => parseCard(card, people));
    },
    get: async (id) => parseCard(await find(id), people),
    comment: (id, author, text) => write('POST', id, '/comments', { body: `${author}: ${text}` }),
    close: (id) => write('PATCH', id, '', { status: 'COMPLETED' }),
  };
}
