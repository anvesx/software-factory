/** A GitHub App and connected people for the tests of this folder. */
import type { FullConnection, GitHubApp } from '#contracts/ports/accounts/connections.ts';

export const PULSE = 'https://pulse.example';
export const app: GitHubApp = {
  id: 7,
  slug: 'f',
  clientId: 'c',
  clientSecret: 's',
  privateKey: 'k',
};

export function connected(
  userId: string,
  changes: { url?: string; repo?: string; projectId?: string } = {},
) {
  const { url = PULSE, repo = 'shop', projectId = 'p1' } = changes;
  const pulse = {
    url,
    projectId,
    projectName: 'Shop',
    personId: `pulse-${userId}`,
    personName: userId,
  };
  const github = { installationId: 1, repositoryId: 2, owner: 'ana', repo };
  return { userId, pulse, github } satisfies FullConnection;
}
