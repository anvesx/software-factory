/** The GitHub repos one person has connected, and the branch their work goes to. */

export type GitHubLink = {
  installationId: number;
  /** GitHub's own number for the repo. It stays the same when the repo is renamed. */
  repositoryId: number;
  owner: string;
  repo: string;
  /** Work starts from this branch, and pull requests go to it. */
  parentBranch: string;
};

/** Every call names the person, so nobody can reach another person's repos. */
export interface RepoStore {
  /** Adds the repo. For a repo already connected it updates the name and keeps the chosen branch. */
  saveRepo(userId: string, link: GitHubLink): Promise<void>;
  /** Throws `RepoNotConnected`. */
  setParentBranch(userId: string, repositoryId: number, branch: string): Promise<void>;
  /** Throws `RepoNotConnected`. */
  dropRepo(userId: string, repositoryId: number): Promise<void>;
}

export class RepoNotConnected extends Error {
  override readonly name = 'RepoNotConnected';
  constructor() {
    super('This repository is not one of your connected repositories');
  }
}
