/** GitHub as one person sees it while connecting: the App, their sign-in, and the repos they may pick. */
import type { GitHubApp, GitHubGrant, GitHubLink, GitHubPerson } from './connections.ts';

export type OfferedRepo = GitHubLink & {
  /** Why the factory cannot work on this repo, or null. */
  problem: string | null;
};

export interface GitHubAccount {
  /** Trades the code GitHub sends after "Create GitHub App" for the App itself. A code works once. */
  createApp(code: string): Promise<GitHubApp>;
  signInUrl(app: GitHubApp, attempt: { state: string; verifier: string; callback: string }): string;
  finishSignIn(
    app: GitHubApp,
    answer: { code: string; verifier: string; callback: string },
  ): Promise<GitHubGrant>;
  /** Whose GitHub account this sign-in belongs to. */
  whoIs(grant: GitHubGrant): Promise<GitHubPerson>;
  /** Only repos where the App is installed and this person may push. */
  repos(grant: GitHubGrant): Promise<OfferedRepo[]>;
  installUrl(app: GitHubApp, state: string): string;
  /** A token for this one repo, for at most an hour. It is made fresh, or taken from memory while it still has 10 minutes. */
  repoToken(app: GitHubApp, link: GitHubLink): Promise<string>;
}

export class GitHubRefused extends Error {
  override readonly name = 'GitHubRefused';
}
