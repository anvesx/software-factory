/** All GitHub routes, joined from the files that each do one part. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { signInRoutes } from './github-signin.ts';
import { testRoute } from './github-test.ts';
import { repoRoutes } from './repos/github-repos.ts';
import { oneRepoRoutes } from './repos/one-repo.ts';

type GitHubDeps = {
  store: ConnectionStore;
  vault: Vault;
  github: GitHubAccount;
  origin: string;
  /** With `repo`, as `owner/name`, it looks only at runs on that repo. */
  hasLiveRuns(userId: string, repo?: string): Promise<boolean>;
  now(): Date;
  newSecret(): string;
};

export function gitHubRoutes(d: GitHubDeps): ApiRoute[] {
  return [...signInRoutes(d), ...repoRoutes(d), ...oneRepoRoutes(d), testRoute(d)];
}
