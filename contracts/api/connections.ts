/** What the Connectors page receives and sends. No answer ever holds a token. */

import type { GitHubLink, PulseLink } from '../ports/accounts/connections.ts';
import type { Assignment } from '../ports/work/assignments.ts';

/** GET /api/connections */
export type ConnectionsView = {
  pulse: PulseLink | null;
  github: GitHubLink | null;
  /** `none`: an admin must create the GitHub App first. */
  gitHubApp: 'none' | 'ready';
  /** The person signed in to GitHub and still has to pick a repo. */
  pickRepo: boolean;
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
export type GitHubBody = { installationId: number; repositoryId: number };

/** POST /api/connections/pulse/test and /api/connections/github/test */
export type TestView = { ok: boolean; note: string };
