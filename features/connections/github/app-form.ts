/** GitHub App creation routes: app-form and created callback. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, Redirect } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { openState, sealState } from '../state.ts';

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
  const { store, vault, github, origin, organization, now, newSecret } = deps;
  const callback = `${origin}/api/connections/github/callback`;

  return [
    {
      method: 'GET',
      path: '/api/connections/github/app-form',
      needs: 'manage-users',
      handle: async ({ me }) => {
        const verifier = newSecret();
        const state = await sealState(vault, 'create-app', me.id, verifier, now());
        const base = organization
          ? `https://github.com/organizations/${encodeURIComponent(organization)}/settings/apps/new`
          : 'https://github.com/settings/apps/new';
        const action = `${base}?state=${encodeURIComponent(state)}`;
        const manifest = JSON.stringify({
          name: `Factory ${now().toISOString().slice(0, 10)}`,
          url: origin,
          redirect_url: `${origin}/api/connections/github/created`,
          callback_urls: [callback],
          setup_url: `${origin}/`,
          public: false,
          default_permissions: {
            contents: 'write',
            workflows: 'write',
            pull_requests: 'write',
            checks: 'read',
            statuses: 'read',
            metadata: 'read',
          },
          default_events: [],
        });
        return { action, manifest };
      },
    },
    {
      method: 'GET',
      path: '/api/connections/github/created',
      needs: 'manage-users',
      handle: async ({ me, query }) => {
        const state = typeof query.state === 'string' ? query.state : '';
        await openState(vault, state, 'create-app', me.id, now());
        if (query.error || !query.code)
          throw new BadRequest(
            'GitHub did not create the App. Try again from the Connectors screen.',
          );
        const app = await github.createApp(query.code);
        await store.saveGitHubApp(app);
        return new Redirect('/');
      },
    },
  ];
}
