/** The API: finds the route, then checks who asks and what was sent before the route's code runs. */
import type { IncomingMessage } from 'node:http';
import type { Me, SessionView } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import { NotAllowed, NotFound } from '#contracts/api/http.ts';
import type { Login, SignInTry } from '#contracts/ports/accounts/login.ts';
import type { People, User } from '#contracts/ports/accounts/people.ts';
import type { Sessions } from '#contracts/ports/accounts/sessions.ts';
import { allowedActions } from '#features/access/access.ts';
import { SignedOut } from '../errors/errors.ts';
import { readCookie } from '../sign-in/cookies.ts';
import { checkText } from './clean-text.ts';
import { matchPath } from './match-path.ts';
import { postedBody } from './posts.ts';

export type ApiDeps = {
  routes: ApiRoute[];
  login: Login;
  people: People;
  sessions: Sessions;
  origin: string;
  newAttempt: () => SignInTry;
};

export async function apiRoute(deps: ApiDeps, req: IncomingMessage, url: URL): Promise<unknown> {
  const findUser = () => deps.sessions.find(readCookie(req, deps.origin, 'factory_session') ?? '');
  if (req.method === 'GET' && url.pathname === '/api/session') {
    return sessionView(await findUser(), deps.login.knownPeople);
  }
  const found = findRoute(deps.routes, req.method, url.pathname);
  if (!found) throw new NotFound('Not found');
  const [route, params] = found;
  const me = checkMay(await findUser(), route.needs);
  const query = Object.fromEntries(url.searchParams);
  const body = route.method === 'GET' ? undefined : await postedBody(req, deps.origin);
  checkText([params, query, body]);
  return route.handle({ me, params, query, body });
}

function findRoute(
  routes: ApiRoute[],
  method: string | undefined,
  pathname: string,
): [ApiRoute, Record<string, string>] | null {
  for (const route of routes) {
    const params = route.method === method ? matchPath(route.path, pathname) : null;
    if (!params) continue;
    return [route, params];
  }
  return null;
}

function sessionView(user: User | null, signInAs: readonly string[]): SessionView {
  const me = meFrom(user);
  const waiting = user && !me ? user.email : null;
  return { me, waiting, allowed: me ? allowedActions(me.role) : [], signInAs: [...signInAs] };
}

/** A person without a role is signed in but is nobody yet: null. */
function meFrom(user: User | null): Me | null {
  if (!user?.role) return null;
  return { id: user.id, email: user.email, name: user.name ?? user.email, role: user.role };
}

function checkMay(user: User | null, needs: ApiRoute['needs']): Me {
  if (!user) throw new SignedOut('Please sign in.');
  const me = meFrom(user);
  if (!me) throw new NotAllowed('An admin has not given you a role yet.');
  if (!allowedActions(me.role).includes(needs)) {
    throw new NotAllowed('Your role does not allow this.');
  }
  return me;
}
