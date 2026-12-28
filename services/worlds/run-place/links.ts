/** Which of a person's connected repos a run belongs to. */
import type { Run } from '#contracts/handoff/run.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';
import type { Place } from '#features/runs/start/place.ts';
import { repoName } from '../repos.ts';

type Used = Pick<Run, 'repo' | 'repositoryId'>;

export function linkOf(links: GitHubLink[], used: Used): GitHubLink {
  const link = links.find((each) => usesLink(used, each));
  if (!link) throw new RepoNotConnected();
  return link;
}

/** Runs from before the repo's number was kept can only be matched by name. */
export function usesLink({ repo, repositoryId }: Used, link: GitHubLink): boolean {
  if (repositoryId !== null) return link.repositoryId === repositoryId;
  return repoName(link).toLowerCase() === repo.toLowerCase();
}

export function placeOf(link: GitHubLink): Place {
  const { repositoryId, parentBranch } = link;
  return { repo: repoName(link), repositoryId, parentBranch };
}
