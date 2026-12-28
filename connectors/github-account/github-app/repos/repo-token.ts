/** Hands out a token that works on one repo only, and remembers it while it is fresh. */
import { z } from 'zod';
import type { GitHubApp } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { appLogin } from '../app-login.ts';
import type { GitHubServer } from '../call.ts';
import { call } from '../call.ts';

const MUST_LAST_MS = 10 * 60 * 1000;
const TOKEN = z.object({ token: z.string().min(1), expires_at: z.iso.datetime({ offset: true }) });
const PERMISSIONS = {
  contents: 'write',
  workflows: 'write',
  pull_requests: 'write',
  checks: 'read',
  statuses: 'read',
};

type Asked = Promise<z.infer<typeof TOKEN>>;

export function repoTokens(api: GitHubServer, now: () => Date) {
  // Promises, not tokens, so steps that ask at the same moment share one request.
  const remembered = new Map<string, Asked>();

  return async (app: GitHubApp, link: GitHubLink): Promise<string> => {
    const key = `${app.id}/${link.installationId}/${link.repositoryId}`;
    const ask = (): Asked => {
      const asked = askForToken(api, app, link, now());
      remembered.set(key, asked);
      asked.catch(() => remembered.delete(key));
      return asked;
    };
    const first = remembered.get(key) ?? ask();
    const held = await first;
    if (Date.parse(held.expires_at) - now().getTime() > MUST_LAST_MS) return held.token;
    // Someone who waited for the same old token may have asked for the new one already.
    const current = remembered.get(key);
    const next = current && current !== first ? current : ask();
    return (await next).token;
  };
}

function askForToken(api: GitHubServer, app: GitHubApp, link: GitHubLink, now: Date) {
  return call(api, {
    method: 'POST',
    path: `/app/installations/${link.installationId}/access_tokens`,
    token: appLogin(app, now),
    body: { repository_ids: [link.repositoryId], permissions: PERMISSIONS },
    answer: TOKEN,
  });
}
