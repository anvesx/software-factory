/** Builds the run routes over in-memory stand-ins, for this folder's tests. */

import type { Me, Role } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import { type Ticket, TicketNotFound, type TicketSource } from '#contracts/ports/ticket-source.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import { runRoutes } from './routes.ts';

export const person = (role: Role, email = `${role}@example.com`): Me => ({
  id: email,
  email,
  name: role,
  role,
});

export function setup(tickets: Ticket[] = [sampleTicket()]) {
  const store = new MemoryRunStore();
  const source: TicketSource = {
    list: async () => tickets,
    get: async (id) => {
      const ticket = tickets.find((t) => t.id === id);
      if (!ticket) throw new TicketNotFound(id);
      return ticket;
    },
    comment: async () => {},
    close: async () => {},
  };
  let count = 0;
  const routes = runRoutes({
    store,
    tickets: source,
    customerId: 'devx',
    repo: sampleRepo(),
    newId: () => `run-${++count}`,
    factoryVersion: 'abc123',
    diffOf: async (patch) => `diff of ${patch.tree}`,
  });
  const call = <T>(route: string, me: Me, params: Record<string, string> = {}, body?: unknown) => {
    const found = routes.find((r: ApiRoute) => `${r.method} ${r.path}` === route);
    if (!found) throw new Error(`No route ${route}`);
    return found.handle({ me, params, query: {}, body }) as Promise<T>;
  };
  return { store, routes, call };
}
