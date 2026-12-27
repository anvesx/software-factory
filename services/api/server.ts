/** The one web server: sign-in, the features' API routes and the console's files. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import { NotFound, Redirect } from '#contracts/api/http.ts';
import { sendError, sendJson } from './errors/errors.ts';
import { sendFile } from './files/files.ts';
import type { ApiDeps } from './routing/router.ts';
import { apiRoute } from './routing/router.ts';
import { signInRoute } from './sign-in/sign-in.ts';

const HEADERS = {
  'content-security-policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self' https://github.com",
  'x-content-type-options': 'nosniff',
};

export function apiServer(deps: ApiDeps) {
  async function answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
    for (const [name, value] of Object.entries(HEADERS)) res.setHeader(name, value);
    try {
      await routeRequest(deps, req, res);
    } catch (error) {
      sendError(res, error, isPageVisit(req));
    }
  }

  return createServer(answer);
}

async function routeRequest(
  deps: ApiDeps,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (!req.url?.startsWith('/')) throw new NotFound('Not found');
  const url = new URL(deps.origin + req.url);
  if (url.pathname.startsWith('/auth/')) return signInRoute(deps, req, res, url);
  if (url.pathname.startsWith('/api/')) return sendAnswer(res, await apiRoute(deps, req, url));
  if (req.method === 'GET') return sendFile(res, deps.consoleDir, url.pathname);
  throw new NotFound('Not found');
}

function sendAnswer(res: ServerResponse, value: unknown): void {
  if (value instanceof Redirect) res.writeHead(303, { location: value.url }).end();
  else sendJson(res, 200, value);
}

/** People open sign-in and GitHub's way back in the browser, so a refusal must be readable there. */
function isPageVisit({ url, headers }: IncomingMessage): boolean {
  return url?.startsWith('/auth/') || headers.accept?.includes('text/html') || false;
}
