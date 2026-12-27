/** GitHub sign-in start and callback routes. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, Redirect } from '#contracts/api/http.ts';
import type { ConnectionStore, GitHubPerson } from '#contracts/ports/accounts/connections.ts';
import { GitHubAccountTaken, NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { readString } from '../read-body.ts';
import { openState, sealState } from '../state.ts';

type Deps = {
  store: ConnectionStore;
  vault: Vault;
  github: GitHubAccount;
  origin: string;
  now(): Date;
  newSecret(): string;
};

export function signInRoutes(d: Deps): ApiRoute[] {
  const callbackUrl = `${d.origin}/api/connections/github/callback`;
  return [
    {
      method: 'GET',
      path: '/api/connections/github/start',
      needs: 'connect',
      handle: async ({ me }) => {
        const app = await d.store.gitHubApp();
        if (!app) throw new NotConnected('GitHub');
        const verifier = d.newSecret();
        const state = await sealState(d.vault, 'sign-in', me.id, verifier, d.now());
        return new Redirect(d.github.signInUrl(app, { state, verifier, callback: callbackUrl }));
      },
    },
    {
      method: 'GET',
      path: '/api/connections/github/callback',
      needs: 'connect',
      handle: async ({ me, query }) => {
        const state = typeof query.state === 'string' ? query.state : '';
        const verifier = await openState(d.vault, state, 'sign-in', me.id, d.now());
        if (query.error)
          throw new BadRequest(
            'GitHub did not give access. Connect GitHub again and press Authorize.',
          );
        const code = readString(query, 'code');
        const app = await d.store.gitHubApp();
        if (!app) throw new NotConnected('GitHub');
        const answer = { code, verifier, callback: callbackUrl };
        const grant = await d.github.finishSignIn(app, answer);
        // The account first: a sign-in with somebody else's account must leave no grant.
        await keepAccount(d.store, me.id, await d.github.whoIs(grant));
        await d.store.saveGrant(me.id, grant);
        return new Redirect('/');
      },
    },
  ];
}

async function keepAccount(store: ConnectionStore, userId: string, person: GitHubPerson) {
  try {
    await store.saveGitHubAccount(userId, person);
  } catch (error) {
    throw error instanceof GitHubAccountTaken ? new BadRequest(error.message) : error;
  }
}
