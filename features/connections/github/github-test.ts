/** Tries a person's saved GitHub repo and says in words whether it works. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';

type Deps = { store: ConnectionStore; github: GitHubAccount };

export function testRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/github/test',
    needs: 'connect',
    handle: async ({ me }) => {
      try {
        await reachRepo(d, me.id);
        return { ok: true, note: 'ok' };
      } catch (error) {
        return { ok: false, note: reasonFor(error) };
      }
    },
  };
}

async function reachRepo(d: Deps, userId: string): Promise<void> {
  const app = await d.store.gitHubApp();
  if (!app) throw new NotConnected('GitHub');
  const { github } = await d.store.of(userId);
  if (!github) throw new NotConnected('GitHub');
  await d.github.repoToken(app, github);
}

/** Only our own refusals are shown: other errors may carry addresses or tokens. */
function reasonFor(error: unknown): string {
  return error instanceof GitHubRefused || error instanceof NotConnected
    ? error.message
    : 'Could not reach GitHub';
}
