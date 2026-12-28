/** Sends a person to GitHub to sign in, and keeps what they bring back. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, Redirect } from '#contracts/api/http.ts';
import type { ConnectionStore, GitHubPerson } from '#contracts/ports/accounts/connections.ts';
import { GitHubAccountTaken, NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { readString } from '../read-body.ts';
import { openState, sealState } from '../state.ts';
import { GITHUB_PAGE } from './new-app/manifest.ts';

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
  return [startRoute(d, callbackUrl), callbackRoute(d, callbackUrl)];
}

function startRoute(d: Deps, callbackUrl: string): ApiRoute {
  return {
    method: 'GET',
    path: '/api/connections/github/start',
    needs: 'connect',
    handle: async ({ me }) => {
      const app = await d.store.gitHubApp();
      if (!app) throw new NotConnected('GitHub');
      const verifier = d.newSecret();
      const visit = { kind: 'sign-in', userId: me.id, verifier } as const;
      const state = await sealState(d.vault, visit, d.now());
      return new Redirect(d.github.signInUrl(app, { state, verifier, callback: callbackUrl }));
    },
  };
}

function callbackRoute(d: Deps, callbackUrl: string): ApiRoute {
  return {
    method: 'GET',
    path: '/api/connections/github/callback',
    needs: 'connect',
    handle: async ({ me, query }) => {
      const state = typeof query.state === 'string' ? query.state : '';
      const expected = { kind: 'sign-in', userId: me.id } as const;
      const verifier = await openState(d.vault, state, expected, d.now());
      if (query.error)
        throw new BadRequest(
          'GitHub did not give access. Connect GitHub again and press Authorize.',
        );
      const code = readString(query, 'code');
      const app = await d.store.gitHubApp();
      if (!app) throw new NotConnected('GitHub');
      const grant = await d.github.finishSignIn(app, { code, verifier, callback: callbackUrl });
      // The account first: a sign-in with somebody else's account must leave no grant.
      await keepAccount(d.store, me.id, await d.github.whoIs(grant));
      await d.store.saveGrant(me.id, grant);
      return new Redirect(GITHUB_PAGE);
    },
  };
}

async function keepAccount(store: ConnectionStore, userId: string, person: GitHubPerson) {
  try {
    await store.saveGitHubAccount(userId, person);
  } catch (error) {
    throw error instanceof GitHubAccountTaken ? new BadRequest(error.message) : error;
  }
}
