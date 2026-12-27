/** A small in-memory people list, and one way to call a route as a given person. */
import type { ApiRequest, ApiRoute } from '#contracts/api/http.ts';
import type { PersonEvent, User } from '#contracts/ports/accounts/people.ts';
import { LastAdmin, NoSuchPerson } from '#contracts/ports/accounts/people.ts';
import { peopleRoutes } from './routes.ts';

/** `calls` lists every write in the order it happened. */
export function setup(rows: User[], events: PersonEvent[] = []) {
  const calls: unknown[][] = [];
  const get = (id: string) => rows.find((row) => row.id === id) ?? null;
  const routes = peopleRoutes({
    people: {
      list: async () => rows,
      get: async (id) => get(id),
      signIn: () => Promise.reject(new Error('not used')),
      invite: async (email, role, by) => {
        calls.push(['invite', email, role, by]);
        return user('new', role, { email });
      },
      change: async (id, change, by) => {
        const found = get(id);
        if (!found) throw new NoSuchPerson();
        if (id === 'last') throw new LastAdmin();
        calls.push(['change', id, change, by]);
        return Object.assign(found, change);
      },
      history: async () => events,
    },
    sessions: {
      start: () => Promise.reject(new Error('not used')),
      find: () => Promise.reject(new Error('not used')),
      end: () => Promise.reject(new Error('not used')),
      endAll: async (id) => void calls.push(['endAll', id]),
    },
  });
  const call = (at: string, input: Partial<ApiRequest> = {}) => {
    const route = routes.find((one) => `${one.method} ${one.path}` === at) as ApiRoute;
    const me = { id: 'root', email: 'root@x.test', name: 'Root', role: 'admin' as const };
    return route.handle({ me, params: {}, query: {}, body: undefined, ...input });
  };
  return { routes, call, calls };
}

export function user(id: string, role: User['role'], changes: Partial<User> = {}): User {
  return {
    id,
    email: `${id}@x.test`,
    name: null,
    role,
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    lastSignInAt: null,
    ...changes,
  };
}
