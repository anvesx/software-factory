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
/**
 * POST /api/connections/pulse/people with `{ url, token, projectId }`.
 * The same with `personId`, sent to /api/connections/pulse, saves the choice.
 */
export type PulsePeopleView = { people: Choice[] };

/** GET /api/connections/github/app-form. The page posts `manifest` to `action`, a GitHub address. */
export type AppForm = { action: string; manifest: string };

export type RepoChoice = GitHubLink & { problem: string | null };
/**
 * GET /api/connections/github/repos. To change the list, POST to /api/connections/github:
 * - itself with `{ installationId, repositoryId }` adds a repo
 * - /branch with `{ repositoryId, branch }` sets its parent branch
 * - /remove with `{ repositoryId }` takes it off
 */
export type ReposView = { repos: RepoChoice[]; installUrl: string };

/** POST /api/connections/pulse/test, and /api/connections/github/test with `{ repositoryId }` */
export type TestView = { ok: boolean; note: string };
