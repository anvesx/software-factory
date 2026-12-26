/** The way in and out: `/auth/start`, `/auth/callback` and `/auth/end`. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NotAllowed, NotFound } from '#contracts/api/http.ts';
import { sendJson } from './errors.ts';
import { checkPost } from './posts.ts';
import type { ApiDeps } from './router.ts';
import { cookie, readCookie, type Sessions } from './sessions.ts';

function redirect(res: ServerResponse, location: string, cookies: string[]): void {
  res.writeHead(302, { location, 'set-cookie': cookies }).end();
}

export async function signInRoute(
  deps: ApiDeps,
  sessions: Sessions,
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): Promise<void> {
  const { login, origin } = deps;
  const at = `${req.method} ${url.pathname}`;
  if (at === 'GET /auth/start') {
    const state = deps.newSecret();
    const to = login.startUrl(state, url.searchParams.get('as') ?? undefined);
    return redirect(res, to, [cookie(origin, 'factory_state', state)]);
  }
  if (at === 'GET /auth/callback') {
    const state = readCookie(req, 'factory_state');
    if (!state || url.searchParams.get('state') !== state) {
      throw new NotAllowed('This sign-in did not start in this browser. Please try again.');
    }
    const person = await login.finish(url);
    if (!deps.roleOf(deps.people, person.email)) {
      throw new NotAllowed(`${person.email} has no role here.`);
    }
    return redirect(res, '/', [
      cookie(origin, 'factory_session', sessions.start(person)),
      cookie(origin, 'factory_state', ''),
    ]);
  }
  if (at === 'POST /auth/end') {
    checkPost(req, origin);
    sessions.end(req);
    res.setHeader('set-cookie', cookie(origin, 'factory_session', ''));
    return sendJson(res, 200, { ok: true });
  }
  throw new NotFound('Not found');
}
