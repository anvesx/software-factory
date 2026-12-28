/** The GitHub half of the in-memory connection store: repos, sign-in grants and accounts. */
import type {
  ConnectionStore,
  GitHubGrant,
  GitHubPerson,
} from '#contracts/ports/accounts/connections.ts';
import { GitHubAccountTaken } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink, RepoStore } from '#contracts/ports/accounts/repos.ts';
import { RepoNotConnected } from '#contracts/ports/accounts/repos.ts';

type SavedGitHub = {
  repos: Map<string, GitHubLink[]>;
  grants: Map<string, GitHubGrant>;
  accounts: Map<string, GitHubPerson>;
};

type GitHubChoices = Pick<
  ConnectionStore,
  | keyof RepoStore
  | 'dropGitHub'
  | 'userOfGitHub'
  | 'saveGitHubAccount'
  | 'saveGrant'
  | 'grant'
  | 'dropGrant'
>;

export function gitHubChoices(saved: SavedGitHub): GitHubChoices {
  return {
    ...repoChoices(saved.repos),
    dropGitHub: async (userId) => {
      saved.repos.delete(userId);
      saved.grants.delete(userId);
      saved.accounts.delete(userId);
    },
    userOfGitHub: async (id) => {
      const found = [...saved.accounts].find(([, person]) => person.id === id);
      return found?.[0] ?? null;
    },
    saveGitHubAccount: async (userId, person) => {
      const owner = [...saved.accounts].find(([, each]) => each.id === person.id)?.[0];
      if (owner && owner !== userId) throw new GitHubAccountTaken(person.login);
      saved.accounts.set(userId, person);
    },
    saveGrant: async (userId, grant) => void saved.grants.set(userId, grant),
    grant: async (userId) => saved.grants.get(userId) ?? null,
    dropGrant: async (userId) => void saved.grants.delete(userId),
  };
}

function repoChoices(saved: Map<string, GitHubLink[]>): RepoStore {
  const find = (userId: string, repositoryId: number) => {
    const found = saved.get(userId)?.find((each) => each.repositoryId === repositoryId);
    if (!found) throw new RepoNotConnected();
    return found;
  };
  return {
    saveRepo: async (userId, link) => {
      const own = saved.get(userId) ?? [];
      const old = own.find((each) => each.repositoryId === link.repositoryId);
      if (old) Object.assign(old, link, { parentBranch: old.parentBranch });
      else saved.set(userId, [...own, { ...link }]);
    },
    setParentBranch: async (userId, repositoryId, branch) => {
      find(userId, repositoryId).parentBranch = branch;
    },
    dropRepo: async (userId, repositoryId) => {
      const gone = find(userId, repositoryId);
      saved.set(
        userId,
        (saved.get(userId) ?? []).filter((each) => each !== gone),
      );
    },
  };
}
