/** The GitHub half of the in-memory connection store: repos, sign-in grants and accounts. */
import type {
  ConnectionStore,
  GitHubGrant,
  GitHubLink,
  GitHubPerson,
} from '#contracts/ports/accounts/connections.ts';
import { GitHubAccountTaken } from '#contracts/ports/accounts/connections.ts';

type SavedGitHub = {
  github: Map<string, GitHubLink>;
  grants: Map<string, GitHubGrant>;
  accounts: Map<string, GitHubPerson>;
};

type GitHubChoices = Pick<
  ConnectionStore,
  | 'saveGitHub'
  | 'dropGitHub'
  | 'userOfGitHub'
  | 'saveGitHubAccount'
  | 'saveGrant'
  | 'grant'
  | 'dropGrant'
>;

export function gitHubChoices(saved: SavedGitHub): GitHubChoices {
  return {
    saveGitHub: async (userId, link) => void saved.github.set(userId, link),
    dropGitHub: async (userId) => {
      saved.github.delete(userId);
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
