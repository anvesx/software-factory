/** A local stand-in for Pulse's REST API: keeps cards in memory and remembers what it was asked. */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import { pulseTickets } from './pulse-tickets.ts';

export const TOKEN = 'pulse_pat_secret123';
export const ANA = 'user-ana';
type Card = Record<string, unknown> & { id: string };

const usual = {
  'Ticket id': '`A-1`',
  'Kind of work': 'bug-fix',
  'Blocked by': 'nothing',
  'May change only': '`src/a`',
};

/** A card as Pulse sends it. A fact set to `null` is left out. */
export function card(id: string, facts: Record<string, string | null> = {}, changes = {}): Card {
  const lines = Object.entries({ ...usual, 'Ticket id': `\`${id}\``, ...facts })
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `- **${name}:** ${value}`);
  return {
    id: `card-${id}`,
    title: `${id} Fix the thing`,
    description: `## Why\n\nBecause.\n\n## Facts\n\n${lines.join('\n')}`,
    status: 'NOT_STARTED',
    creator: { id: ANA, name: 'Ana' },
    ...changes,
  };
}

type Asked = { route: string; token: string | undefined; body: unknown };
type Broken =
  | { status: number; body: string; headers?: Record<string, string>; only?: string; hang?: true }
  | undefined;

export async function connect(t: TestContext, cards: Card[]) {
  const asked: Asked[] = [];
  const state: { broken: Broken; now: number } = { broken: undefined, now: 0 };
  const server = createServer(async (request, response) => {
    let text = '';
    for await (const chunk of request) text += chunk;
    const route = `${request.method} ${request.url}`;
    const body = text ? JSON.parse(text) : null;
    asked.push({ route, token: request.headers.authorization, body });
    const found = cards.find(({ id }) => request.url?.startsWith(`/api/tasks/${id}`));
    if (request.method === 'PATCH' && found && !state.broken) Object.assign(found, body);
    const answer = JSON.stringify(found ? { item: found } : { items: cards });
    const only = state.broken?.only;
    const broken = !only || only === request.method ? state.broken : undefined;
    if (broken?.hang) return;
    const headers = { 'content-type': 'application/json', ...broken?.headers };
    response.writeHead(broken?.status ?? 200, headers);
    response.end(broken?.body ?? answer);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const stop = () =>
    new Promise<void>((done) => {
      server.close(() => done());
      server.closeAllConnections();
    });
  t.after(stop);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const logged: string[] = [];
  const source = pulseTickets({
    url,
    log: (line) => logged.push(line),
    token: TOKEN,
    projectId: 'project-1',
    people: { [ANA]: 'ana@factory.local' },
    now: () => state.now,
  });
  const writes = () => asked.filter((a) => !a.route.startsWith('GET '));
  return { source, asked, state, stop, url, logged, writes };
}
