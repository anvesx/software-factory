/** The connections store in Postgres using sealed secrets from the vault. */

import type { Pool } from 'pg';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { saveGitHubAccount, userOfGitHub } from './github-accounts.ts';
import { getGitHubApp, saveGitHubApp } from './github-app.ts';
import { dropGitHub, dropGrant, grant, saveGrant } from './github-links.ts';
import { dropPulse, pulseToken, savePulse } from './pulse-links.ts';
import { complete, of } from './read-connections.ts';
import { dropRepo, saveRepo, setParentBranch } from './repos/repos.ts';

export function postgresConnections({
  pool,
  vault,
  now,
}: {
  pool: Pool;
  vault: Vault;
  now: () => Date;
}): ConnectionStore {
  return {
    of: (userId) => of(pool, userId),
    complete: () => complete(pool),
    savePulse: (userId, link, token) => savePulse({ pool, vault, userId, link, token }),
    pulseToken: (userId) => pulseToken(pool, vault, userId),
    dropPulse: (userId) => dropPulse(pool, userId),
    saveRepo: (userId, link) => saveRepo(pool, userId, link),
    setParentBranch: (userId, repositoryId, branch) =>
      setParentBranch(pool, { userId, repositoryId }, branch),
    dropRepo: (userId, repositoryId) => dropRepo(pool, { userId, repositoryId }),
    dropGitHub: (userId) => dropGitHub(pool, userId),
    saveGitHubAccount: (userId, person) => saveGitHubAccount(pool, userId, person),
    userOfGitHub: (githubId) => userOfGitHub(pool, githubId),
    saveGrant: (userId, grant) => saveGrant(pool, vault, userId, grant),
    grant: (userId) => grant(pool, vault, userId, now),
    dropGrant: (userId) => dropGrant(pool, userId),
    gitHubApp: () => getGitHubApp(pool, vault),
    saveGitHubApp: (app) => saveGitHubApp(pool, vault, app),
  };
}
