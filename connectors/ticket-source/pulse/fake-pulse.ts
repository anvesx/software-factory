/** A local stand-in for Pulse's REST API: keeps cards in memory and remembers what it was asked. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import type { Card } from './fake-card.ts';
import { ANA, TOKEN } from './fake-card.ts';
import { pulseTickets } from './pulse-tickets.ts';

type Asked = { route: string; token: string | undefined; body: unknown };
type Broken =
  | { status: number; body: string; headers?: Record<string, string>; only?: string; hang?: true }
  | undefined;

export async function connect(t: TestContext, cards: Card[]) {
  const asked: Asked[] = [];
  const state: { broken: Broken; now: number } = { broken: undefined, now: 0 };
  const server = createServer((request, response) =>
    handleRequest({ request, response, cards, asked, state }),
  );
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

type HandleRequestOptions = {
  request: IncomingMessage;
  response: ServerResponse;
  cards: Card[];
  asked: Asked[];
  state: { broken: Broken; now: number };
};

async function handleRequest(options: HandleRequestOptions): Promise<void> {
  const { request, response, cards, asked, state } = options;
  const text = await readBody(request);
  const method = request.method ?? 'GET';
  const route = `${method} ${request.url}`;
  const body = text ? JSON.parse(text) : null;
  asked.push({ route, token: request.headers.authorization, body });
  const found = cards.find(({ id }) => request.url?.startsWith(`/api/tasks/${id}`));
  if (method === 'PATCH' && found && !state.broken) Object.assign(found, body);
  const answer = JSON.stringify(found ? { item: found } : { items: cards });
  const broken = brokenFor(state, method);
  if (broken?.hang) return;
  response.writeHead(broken?.status ?? 200, {
    'content-type': 'application/json',
    ...broken?.headers,
  });
  response.end(broken?.body ?? answer);
}

async function readBody(request: IncomingMessage): Promise<string> {
  let text = '';
  for await (const chunk of request) text += chunk;
  return text;
}

function brokenFor(state: { broken: Broken; now: number }, method: string): Broken {
  const only = state.broken?.only;
  return !only || only === method ? state.broken : undefined;
}
