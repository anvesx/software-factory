/** Asks GitHub whether a branch exists in one connected repo. */
import { z } from 'zod';
import type { GitHubApp } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import type { GitHubServer } from '../call.ts';
import { call, NotOnGitHub } from '../call.ts';

const BRANCH = z.object({ name: z.string() });

type RepoToken = (app: GitHubApp, link: GitHubLink) => Promise<string>;

export function branchExists(api: GitHubServer, repoToken: RepoToken) {
  return async (app: GitHubApp, link: GitHubLink, branch: string): Promise<boolean> => {
    // Outside the try: a 404 here means the App lost the repo, not that the branch is missing.
    const token = await repoToken(app, link);
    const repo = `/repos/${encodeURIComponent(link.owner)}/${encodeURIComponent(link.repo)}`;
    const path = `${repo}/branches/${encodeURIComponent(branch)}`;
    try {
      const found = await call(api, { method: 'GET', path, token, answer: BRANCH });
      // GitHub sends a renamed branch's old name on to the new one, so the name is compared.
      return found.name === branch;
    } catch (error) {
      if (error instanceof NotOnGitHub) return false;
      throw error;
    }
  };
}
