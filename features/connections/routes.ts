/** Main route registry for connections, joining all parts. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import type { Assignments } from '#contracts/ports/work/assignments.ts';
import { gitHubRoutes } from './github/github.ts';
import { appFormRoutes } from './github/new-app/app-form.ts';
import { pulseRoutes } from './pulse/pulse.ts';

export type ConnectionsDeps = {
  store: ConnectionStore;
  vault: Vault;
  pulse: PulseAccount;
  github: GitHubAccount;
  assignments: Assignments;
  pulseUrls: string[];
  origin: string;
  organization: string | null;
  firstLook(userId: string): Promise<void>;
  /** With `repo`, as `owner/name`, it looks only at runs on that repo. */
  hasLiveRuns(userId: string, repo?: string): Promise<boolean>;
  now(): Date;
  newSecret(): string;
};

export function connectionRoutes(deps: ConnectionsDeps): ApiRoute[] {
  return [viewRoute(deps), ...pulseRoutes(deps), ...gitHubRoutes(deps), ...appFormRoutes(deps)];
}

function viewRoute({ store, assignments, pulseUrls }: ConnectionsDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/connections',
    needs: 'connect',
    handle: async ({ me }) => {
      const connection = await store.of(me.id);
      const app = await store.gitHubApp();
      const grant = await store.grant(me.id);
      return {
        pulse: connection.pulse,
        repos: connection.repos,
        gitHubApp: app ? 'ready' : 'none',
        canAddRepos: grant !== null,
        pulseUrls,
        assignments: await assignments.list(me.id),
      };
    },
  };
}
