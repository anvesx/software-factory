/** The way in and out: `/auth/start`, `/auth/callback` and `/auth/end`. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NotAllowed, NotFound } from '#contracts/api/http.ts';
import { SESSION_SECONDS } from '#contracts/ports/accounts/sessions.ts';
import { sendJson } from '../errors/errors.ts';
import { checkPost } from '../routing/posts.ts';
import type { ApiDeps } from '../routing/router.ts';
import { cookie, readCookie } from './cookies.ts';
import { readTry, writeTry } from './sign-in-try.ts';

const TRY_SECONDS = 600;

function start(deps: ApiDeps, res: ServerResponse, url: URL): void {
  const attempt = deps.newAttempt();
  const location = deps.login.startUrl(attempt, url.searchParams.get('as') ?? undefined);
  const tryCookie = cookie(deps.origin, 'factory_try', writeTry(attempt), TRY_SECONDS);
  res.writeHead(302, { location, 'set-cookie': tryCookie }).end();
}

async function finish(
  deps: ApiDeps,
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): Promise<void> {
  const clearTry = cookie(deps.origin, 'factory_try', '');
  // Set first, so a refusal further down clears the try as well: each try works once.
  res.setHeader('set-cookie', clearTry);
  const attempt = readTry(readCookie(req, 'factory_try'));
  if (!attempt || attempt.state !== url.searchParams.get('state')) {
    throw new NotAllowed('This sign-in did not start in this browser. Please try again.');
  }
  const user = await deps.people.signIn(await deps.login.finish(url, attempt));
  if (!user.active) throw new NotAllowed('An admin switched this account off.');
  const secret = await deps.sessions.start(user.id);
  const session = cookie(deps.origin, 'factory_session', secret, SESSION_SECONDS);
  // The browser forgets its earlier session here, so nobody else should be able to use it either.
  await deps.sessions.end(readCookie(req, 'factory_session') ?? '');
  res.writeHead(302, { location: '/', 'set-cookie': [clearTry, session] }).end();
}

async function end(deps: ApiDeps, req: IncomingMessage, res: ServerResponse): Promise<void> {
  checkPost(req, deps.origin);
  await deps.sessions.end(readCookie(req, 'factory_session') ?? '');
  res.setHeader('set-cookie', cookie(deps.origin, 'factory_session', ''));
  sendJson(res, 200, { ok: true });
}

export async function signInRoute(
  deps: ApiDeps,
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): Promise<void> {
  const asked = `${req.method} ${url.pathname}`;
  if (asked === 'GET /auth/start') return start(deps, res, url);
  if (asked === 'GET /auth/callback') return finish(deps, req, res, url);
  if (asked === 'POST /auth/end') return end(deps, req, res);
  throw new NotFound('Not found');
}
