/** The factory's GitHub App: create it, connect a person's repo, get tokens for that repo. */
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import { branchExists } from './repos/branch-exists.ts';
import { repoTokens } from './repos/repo-token.ts';
import { repos } from './repos/repos.ts';
import { createApp, finishSignIn, signInUrl } from './sign-in/sign-in.ts';
import { whoIs } from './sign-in/who-is.ts';

export type GitHubAccountOptions = {
  now: () => Date;
  apiUrl?: string;
  webUrl?: string;
  fetch?: typeof globalThis.fetch;
};

export function gitHubAccount({
  now,
  apiUrl = 'https://api.github.com',
  webUrl = 'https://github.com',
  fetch = globalThis.fetch,
}: GitHubAccountOptions): GitHubAccount {
  const api = { url: apiUrl, fetch };
  const web = { url: webUrl, fetch };
  const repoToken = repoTokens(api, now);
  return {
    createApp: (code) => createApp(api, code),
    signInUrl: (app, attempt) => signInUrl(webUrl, app, attempt),
    finishSignIn: (app, answer) => finishSignIn(web, app, answer, now()),
    whoIs: (grant) => whoIs(api, grant),
    repos: (grant) => repos(api, grant),
    installUrl: (app, state) =>
      `${webUrl}/apps/${app.slug}/installations/new?state=${encodeURIComponent(state)}`,
    repoToken,
    branchExists: branchExists(api, repoToken),
  };
}
