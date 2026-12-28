/** Finds a repo among this person's own, so nobody reaches another person's by its number. */
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';

export async function connectedRepo(
  store: ConnectionStore,
  userId: string,
  repositoryId: number,
): Promise<GitHubLink> {
  const { repos } = await store.of(userId);
  const link = repos.find((each) => each.repositoryId === repositoryId);
  if (!link) throw new RepoNotConnected();
  return link;
}
