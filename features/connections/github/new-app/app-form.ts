/** Lets an admin create the factory's GitHub App: the form to send, and the answer GitHub returns. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, Redirect } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { openState, sealState } from '../../state.ts';
import { appManifest, GITHUB_PAGE, newAppPage } from './manifest.ts';

type AppFormDeps = {
  store: ConnectionStore;
  vault: Vault;
  github: GitHubAccount;
  origin: string;
  organization: string | null;
  now(): Date;
  newSecret(): string;
};

export function appFormRoutes(deps: AppFormDeps): ApiRoute[] {
  return [formRoute(deps), createdRoute(deps)];
}

function formRoute({ vault, origin, organization, now, newSecret }: AppFormDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/connections/github/app-form',
    needs: 'manage-users',
    handle: async ({ me }) => {
      const visit = { kind: 'create-app', userId: me.id, verifier: newSecret() } as const;
      const state = await sealState(vault, visit, now());
      const action = `${newAppPage(organization)}?state=${encodeURIComponent(state)}`;
      return { action, manifest: appManifest(origin, now()) };
    },
  };
}

function createdRoute({ store, vault, github, now }: AppFormDeps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/connections/github/created',
    needs: 'manage-users',
    handle: async ({ me, query }) => {
      const state = typeof query.state === 'string' ? query.state : '';
      await openState(vault, state, { kind: 'create-app', userId: me.id }, now());
      if (query.error || !query.code)
        throw new BadRequest(
          'GitHub did not create the App. Try again from the Connectors screen.',
        );
      const app = await github.createApp(query.code);
      await store.saveGitHubApp(app);
      return new Redirect(GITHUB_PAGE);
    },
  };
}
