/** Find a matching repo from the GitHub repos list. */
import { BadRequest } from '#contracts/api/http.ts';
import type { OfferedRepo } from '#contracts/ports/accounts/github-account.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';

export function findRepo(
  repos: OfferedRepo[],
  installationId: number,
  repositoryId: number,
): GitHubLink {
  const match = repos.find(
    (r) => r.installationId === installationId && r.repositoryId === repositoryId,
  );
  if (!match || match.problem) throw new BadRequest('Select a repository from the list.');
  return {
    installationId: match.installationId,
    repositoryId: match.repositoryId,
    owner: match.owner,
    repo: match.repo,
    parentBranch: match.parentBranch,
  };
}
