/** What the Connectors page receives and sends. No answer ever holds a token. */

import type { PulseLink } from '../ports/accounts/connections.ts';
import type { GitHubLink } from '../ports/accounts/repos.ts';
import type { Assignment } from '../ports/work/assignments.ts';

/** GET /api/connections */
export type ConnectionsView = {
  pulse: PulseLink | null;
  repos: GitHubLink[];
  /** `none`: an admin must create the GitHub App first. */
  gitHubApp: 'none' | 'ready';
  /** The person's GitHub sign-in still works, so the page can offer repos to add. */
  canAddRepos: boolean;
  /** The Pulse addresses this factory may talk to. */
  pulseUrls: string[];
  assignments: Assignment[];
};

export type Choice = { id: string; name: string };
/** POST /api/connections/pulse/projects with `{ url, token }` */
export type ProjectsView = { projects: Choice[] };
/** POST /api/connections/pulse/people with `{ url, token, projectId }` */
export type PulsePeopleView = { people: Choice[] };
/** POST /api/connections/pulse */
export type PulseBody = { url: string; token: string; projectId: string; personId: string };

/** GET /api/connections/github/app-form. The page posts `manifest` to `action`, a GitHub address. */
export type AppForm = { action: string; manifest: string };

export type RepoChoice = GitHubLink & { problem: string | null };
/** GET /api/connections/github/repos */
export type ReposView = { repos: RepoChoice[]; installUrl: string };
/** POST /api/connections/github */
export type AddRepoBody = { installationId: number; repositoryId: number };
/** POST /api/connections/github/branch */
export type ParentBranchBody = { repositoryId: number; branch: string };
/** POST /api/connections/github/remove and /api/connections/github/test */
export type RepoBody = { repositoryId: number };

/** POST /api/connections/pulse/test and /api/connections/github/test */
export type TestView = { ok: boolean; note: string };
