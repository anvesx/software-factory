/** Offers the repos a person's sign-in can reach, and saves or drops the one they pick. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { ConnectionBusy } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { readInt } from '../read-body.ts';
import { sealState } from '../state.ts';
import { findRepo } from './find-repo.ts';

type Deps = {
  store: ConnectionStore;
  vault: Vault;
  github: GitHubAccount;
  hasLiveRuns(userId: string): Promise<boolean>;
  now(): Date;
  newSecret(): string;
};

export function repoRoutes(d: Deps): ApiRoute[] {
  return [offerRoute(d), saveRoute(d), dropRoute(d)];
}

function offerRoute(d: Deps): ApiRoute {
  return {
    method: 'GET',
    path: '/api/connections/github/repos',
    needs: 'connect',
    handle: async ({ me }) => {
      const app = await d.store.gitHubApp();
      if (!app) throw new NotConnected('GitHub');
      const repos = await d.github.repos(await grantOf(d.store, me.id));
      const visit = { kind: 'sign-in', userId: me.id, verifier: d.newSecret() } as const;
      const state = await sealState(d.vault, visit, d.now());
      return { repos, installUrl: d.github.installUrl(app, state) };
    },
  };
}

async function grantOf(store: ConnectionStore, userId: string) {
  const grant = await store.grant(userId);
  if (!grant) throw new NotConnected('GitHub');
  return grant;
}

function saveRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/github',
    needs: 'connect',
    handle: async ({ me, body }) => {
      const link = findRepo(
        await d.github.repos(await grantOf(d.store, me.id)),
        readInt(body, 'installationId'),
        readInt(body, 'repositoryId'),
      );
      const prev = (await d.store.of(me.id)).github;
      const same =
        prev?.installationId === link.installationId && prev?.repositoryId === link.repositoryId;
      if (!same && (await d.hasLiveRuns(me.id))) throw new ConnectionBusy();
      await d.store.saveGitHub(me.id, link);
      await d.store.dropGrant(me.id);
    },
  };
}

function dropRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/github/drop',
    needs: 'connect',
    handle: async ({ me }) => {
      if (await d.hasLiveRuns(me.id)) throw new ConnectionBusy();
      await d.store.dropGitHub(me.id);
      await d.store.dropGrant(me.id);
    },
  };
}
