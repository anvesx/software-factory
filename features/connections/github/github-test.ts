/** GitHub test route. */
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
      let ok = true;
      let note = 'ok';
      try {
        const app = await d.store.gitHubApp();
        if (!app) throw new NotConnected('GitHub');
        const c = await d.store.of(me.id);
        if (!c.github) throw new NotConnected('GitHub');
        await d.github.repoToken(app, c.github);
      } catch (e) {
        ok = false;
        note =
          e instanceof GitHubRefused || e instanceof NotConnected
            ? e.message
            : 'Could not reach GitHub';
      }
      return { ok, note };
    },
  };
}
