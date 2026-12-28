/** Tries one of a person's connected repos and says in words whether it works. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import { readInt } from '../read-body.ts';
import { connectedRepo } from './repos/connected-repo.ts';

type Deps = { store: ConnectionStore; github: GitHubAccount };

export function testRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/github/test',
    needs: 'connect',
    handle: async ({ me, body }) => {
      const repositoryId = readInt(body, 'repositoryId');
      try {
        await reachRepo(d, me.id, repositoryId);
        return { ok: true, note: 'ok' };
      } catch (error) {
        return { ok: false, note: reasonFor(error) };
      }
    },
  };
}

async function reachRepo(d: Deps, userId: string, repositoryId: number): Promise<void> {
  const app = await d.store.gitHubApp();
  if (!app) throw new NotConnected('GitHub');
  await d.github.repoToken(app, await connectedRepo(d.store, userId, repositoryId));
}

/** Only our own refusals are shown: other errors may carry addresses or tokens. */
function reasonFor(error: unknown): string {
  const ours = [GitHubRefused, NotConnected, RepoNotConnected];
  return ours.some((type) => error instanceof type)
    ? (error as Error).message
    : 'Could not reach GitHub';
}
