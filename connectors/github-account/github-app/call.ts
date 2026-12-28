/** The one place that talks HTTP to GitHub. Every answer is checked before it is used. */
import type { z } from 'zod';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';

/** GitHub answered 404: it does not exist, or this token may not see it. */
export class NotOnGitHub extends GitHubRefused {}

const TIMEOUT_MS = 15_000;

export type GitHubServer = { url: string; fetch: typeof globalThis.fetch };

export type GitHubRequest<Answer> = {
  method: 'GET' | 'POST';
  path: string;
  /** The path as an error may show it, for a path that holds a secret. */
  shownPath?: string;
  token?: string;
  body?: unknown;
  answer: z.ZodType<Answer>;
};

export async function call<Answer>(
  server: GitHubServer,
  request: GitHubRequest<Answer>,
): Promise<Answer> {
  const response = await send(server, request);
  const shown = `GitHub ${request.method} ${request.shownPath ?? request.path}`;
  if (response.status === 404) throw new NotOnGitHub(`${shown} answered 404. Try again later.`);
  if (response.status === 401)
    throw new GitHubRefused(`${shown} answered 401. Connect GitHub again.`);
  if (!response.ok)
    throw new GitHubRefused(`${shown} answered ${response.status}. Try again later.`);
  const json: unknown = await response.json().catch(() => null);
  // A refused sign-in is a 200 that holds an `error`.
  if (json && typeof json === 'object' && 'error' in json)
    throw new GitHubRefused('GitHub refused the sign in. Connect GitHub again.');
  const checked = request.answer.safeParse(json);
  if (checked.success) return checked.data;
  const field = checked.error.issues[0]?.path.join('.') || 'an object';
  throw new GitHubRefused(`${shown} did not send ${field}. Try again later.`);
}

async function send(
  { url, fetch }: GitHubServer,
  { method, path, token, body }: GitHubRequest<unknown>,
): Promise<Response> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  try {
    return await fetch(`${url}${path}`, {
      method,
      headers,
      body: body === undefined ? null : JSON.stringify(body),
      // A redirect could carry the token to another server.
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The cause may quote the request, so it is left out.
    throw new GitHubRefused('Cannot reach GitHub. Try again later.');
  }
}
