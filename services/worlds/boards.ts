/** One Pulse ticket source per person, kept for as long as their link and token stay the same. */
import { pulseTickets } from '#connectors/ticket-source/pulse/pulse-tickets.ts';
import type { ConnectionStore, PulseLink } from '#contracts/ports/accounts/connections.ts';
import type { AssignmentFeed } from '#contracts/ports/work/assignments.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';

export type Board = TicketSource & AssignmentFeed;
export type PeopleList = { list(): Promise<{ id: string; email: string }[]> };

type Options = {
  connections: Pick<ConnectionStore, 'complete' | 'pulseToken'>;
  people: PeopleList;
  now: () => number;
  fetch: typeof globalThis.fetch;
};

/** `emails` is the record the board reads on every use, so filling it again updates the board. */
type KeptBoard = { madeFrom: string; board: Board; emails: Record<string, string> };

export function boards({ connections, people, now, fetch }: Options) {
  const kept = new Map<string, KeptBoard>();

  /** The email of each factory user, by their id on this Pulse. */
  async function emailsOn(pulseUrl: string): Promise<Record<string, string>> {
    const [users, complete] = await Promise.all([people.list(), connections.complete()]);
    const emailOf = new Map(users.map(({ id, email }) => [id, email]));
    const emails: Record<string, string> = {};
    for (const { userId, pulse } of complete) {
      const email = emailOf.get(userId);
      if (email && pulse.url === pulseUrl) emails[pulse.personId] = email;
    }
    return emails;
  }

  function makeBoard(link: PulseLink, token: string, madeFrom: string): KeptBoard {
    const emails: Record<string, string> = {};
    const { url, projectId } = link;
    const board = pulseTickets({ url, token, projectId, people: emails, now, fetch });
    return { madeFrom, board, emails };
  }

  return async function boardOf(userId: string, link: PulseLink): Promise<Board> {
    const token = await connections.pulseToken(userId);
    const latestEmails = await emailsOn(link.url);
    const madeFrom = JSON.stringify([link.url, link.projectId, token]);

    let own = kept.get(userId);
    if (own?.madeFrom !== madeFrom) {
      own = makeBoard(link, token, madeFrom);
      kept.set(userId, own);
    }
    for (const pulseId of Object.keys(own.emails)) delete own.emails[pulseId];
    Object.assign(own.emails, latestEmails);
    return own.board;
  };
}
