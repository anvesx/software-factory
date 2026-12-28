/** Builds the run routes over in-memory stand-ins, for this folder's tests. */

import type { Me, Role } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import type { Ticket, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleTicket } from '#packages/test-kit/samples.ts';
import { runRoutes } from '../routes.ts';
import type { Place, StartWorld } from './place.ts';
import type { StartDeps } from './start.ts';

export const person = (role: Role, email = `${role}@example.com`): Me => ({
  id: email,
  email,
  name: role,
  role,
});

export function setup(
  tickets: Ticket[] = [sampleTicket()],
  worldFor: StartDeps['worldFor'] = async () => worldOf(sourceOf(tickets)),
) {
  const store = new MemoryRunStore();
  let count = 0;
  const deps = {
    store,
    worldFor,
    customerId: 'devx',
    newId: () => `run-${++count}`,
    factoryVersion: 'abc123',
  };
  const routes = runRoutes({ ...deps, diffOf: async (patch) => `diff of ${patch.tree}` });
  const call = <T>(route: string, me: Me, params: Record<string, string> = {}, body?: unknown) => {
    const found = routes.find((r: ApiRoute) => `${r.method} ${r.path}` === route);
    if (!found) throw new Error(`No route ${route}`);
    return found.handle({ me, params, query: {}, body }) as Promise<T>;
  };
  return { store, deps, routes, call };
}

const DEMO: Place = { repo: 'demo', repositoryId: null, parentBranch: 'main' };

export function worldOf(tickets: TicketSource, repos: Place[] = [DEMO]): StartWorld {
  return { tickets, repos, branchExists: async () => true };
}

export function sourceOf(tickets: Ticket[]): TicketSource {
  return {
    list: async () => tickets,
    get: async (id) => {
      const ticket = tickets.find((t) => t.id === id);
      if (!ticket) throw new TicketNotFound(id);
      return ticket;
    },
    comment: () => Promise.resolve(),
    close: () => Promise.resolve(),
  };
}
