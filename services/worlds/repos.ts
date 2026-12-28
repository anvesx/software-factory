/** Each person's GitHub repo, ready for a run: where to push, and how to install and check it. */
import { gitHub } from '#connectors/code-host/github/github.ts';
import { repoFileReader } from '#connectors/code-host/github/read-file/read-file.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { GitHubApp } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import type { ReadFile } from '../repo-prep/files/repo-files.ts';
import { remember } from './remember.ts';

/** A run that waits for a free place asks for its repo every second. GitHub need not hear it. */
const KEEP_MS = 30_000;

export type RepoWorld = { codeHost: CodeHost; repo: RepoProfile };

export type RepoOptions = {
  gitHub: Pick<GitHubAccount, 'repoToken'>;
  profileFor: (repo: {
    name: string;
    remoteUrl: string;
    readFile: ReadFile;
  }) => Promise<Omit<RepoProfile, 'parentBranch'>>;
  now: () => number;
  fetch: typeof globalThis.fetch;
  /** Only tests set it, to use a git repo on this computer in place of the one on GitHub. */
  remoteUrlFor?: ((link: GitHubLink) => string) | undefined;
};

export function repos({ gitHub: account, profileFor, now, fetch, remoteUrlFor }: RepoOptions) {
  const keep = remember<RepoWorld>({ keepMs: KEEP_MS, now });

  async function makeRepo(app: GitHubApp, link: GitHubLink): Promise<RepoWorld> {
    const { owner, repo, parentBranch } = link;
    const token = () => account.repoToken(app, link);
    const onGitHub = await gitHub({ owner, repo, token, fetch, parentBranch });
    const codeHost = remoteUrlFor ? { ...onGitHub, remoteUrl: remoteUrlFor(link) } : onGitHub;
    const profile = await profileFor({
      name: repoName(link),
      remoteUrl: codeHost.remoteUrl,
      readFile: repoFileReader({ owner, repo, token, fetch, branch: parentBranch }),
    });
    return { codeHost, repo: { ...profile, parentBranch } };
  }

  return (userId: string, app: GitHubApp, link: GitHubLink): Promise<RepoWorld> =>
    keep(JSON.stringify([userId, app.id, link]), () => makeRepo(app, link));
}

export function repoName({ owner, repo }: GitHubLink): string {
  return `${owner}/${repo}`;
}
