/** The API: finds the route, then checks who asks and what was sent before the route's code runs. */
import type { IncomingMessage } from 'node:http';
import type { Action } from '#contracts/api/actions.ts';
import type { Me, Role } from '#contracts/api/console.ts';
import { type ApiRoute, BadRequest, NotAllowed, NotFound } from '#contracts/api/http.ts';
import type { Login } from '#contracts/ports/login.ts';
import { SignedOut } from './errors.ts';
import { checkPost, readBody } from './posts.ts';
import type { Sessions } from './sessions.ts';

export type ApiDeps = {
  routes: ApiRoute[];
  login: Login;
  people: Record<string, Role>;
  roleOf: (people: Record<string, Role>, email: string) => Role | null;
  allowedActions: (role: Role) => Action[];
  consoleDir: string;
  origin: string;
  newSecret: () => string;
  now: () => Date;
};

function match(pattern: string, pathname: string): Record<string, string> | null {
  const wanted = pattern.split('/');
  const given = pathname.split('/');
  const fits = (part: string, i: number) => (part.startsWith(':') ? given[i] : part === given[i]);
  if (wanted.length !== given.length || !wanted.every(fits)) return null;
  try {
    const values = wanted.flatMap((part, i) =>
      part.startsWith(':') ? [[part.slice(1), decodeURIComponent(given[i] ?? '')]] : [],
    );
    return Object.fromEntries(values);
  } catch {
    throw new BadRequest('The address is not valid.');
  }
}

function whoIs(deps: ApiDeps, sessions: Sessions, req: IncomingMessage): Me | null {
  const person = sessions.find(req);
  const role = person && deps.roleOf(deps.people, person.email);
  return person && role ? { ...person, role } : null;
}

export async function apiRoute(
  deps: ApiDeps,
  sessions: Sessions,
  req: IncomingMessage,
  pathname: string,
): Promise<unknown> {
  const me = whoIs(deps, sessions, req);
  if (req.method === 'GET' && pathname === '/api/session') {
    const allowed = me ? deps.allowedActions(me.role) : [];
    return { me, allowed, signInAs: deps.login.knownPeople };
  }
  for (const route of deps.routes) {
    const params = route.method === req.method ? match(route.path, pathname) : null;
    if (!params) continue;
    if (!me) throw new SignedOut('Please sign in.');
    if (!deps.allowedActions(me.role).includes(route.needs)) {
      throw new NotAllowed('Your role does not allow this.');
    }
    if (route.method === 'GET') return route.handle({ me, params, body: undefined });
    checkPost(req, deps.origin);
    return route.handle({ me, params, body: await readBody(req) });
  }
  throw new NotFound('Not found');
}
