/** Each person's runs use that person's own Pulse board and GitHub repos. */
import type { Run } from '#contracts/handoff/run.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import type { StartWorld } from '#features/runs/start/place.ts';
import type { Board, PeopleList } from './boards.ts';
import { boards } from './boards.ts';
import type { RepoOptions, RepoWorld } from './repos.ts';
import { repos } from './repos.ts';
import { linkOf, placeOf } from './run-place/links.ts';

export type RunRepo = Pick<Run, 'ownerId' | 'repo' | 'repositoryId' | 'parentBranch'>;

export type Worlds = {
  /** The person's cards. Needs only Pulse, so it works before GitHub is connected. */
  tickets(userId: string): Promise<Board>;
  /** Cheap: for listing cards and starting a run. */
  board(userId: string): Promise<StartWorld & { tickets: Board }>;
  /** Everything the steps of this run need. */
  full(run: RunRepo): Promise<{ tickets: Board } & RepoWorld>;
};

type Options = Omit<RepoOptions, 'fetch' | 'gitHub'> & {
  connections: Pick<ConnectionStore, 'of' | 'complete' | 'pulseToken' | 'gitHubApp'>;
  gitHub: Pick<GitHubAccount, 'repoToken' | 'branchExists'>;
  people: PeopleList;
  fetch?: typeof globalThis.fetch | undefined;
};

export function ownerWorlds(options: Options): Worlds {
  const { connections, gitHub, fetch = globalThis.fetch } = options;
  const boardOf = boards({ ...options, fetch });
  const repoOf = repos({ ...options, fetch });

  async function tickets(userId: string) {
    const { pulse } = await connections.of(userId);
    if (!pulse) throw new NotConnected('Pulse');
    return boardOf(userId, pulse);
  }

  const askBranch =
    (links: GitHubLink[]): StartWorld['branchExists'] =>
    async (place, branch) =>
      gitHub.branchExists(await appOf(connections), linkOf(links, place), branch);

  async function board(userId: string) {
    const { pulse, links } = await linksOf(connections, userId);
    const tickets = await boardOf(userId, pulse);
    return { tickets, repos: links.map(placeOf), branchExists: askBranch(links) };
  }

  async function full(run: RunRepo) {
    if (!run.ownerId) throw new Error('This run has no owner');
    const { pulse, links } = await linksOf(connections, run.ownerId);
    // The run's own branch: the connection may have changed since it started.
    const link = { ...linkOf(links, run), parentBranch: run.parentBranch };
    const app = await appOf(connections);
    const tickets = await boardOf(run.ownerId, pulse);
    return { tickets, ...(await repoOf(run.ownerId, app, link)) };
  }

  return { tickets, board, full };
}

async function linksOf(connections: Options['connections'], userId: string) {
  const { pulse, repos: links } = await connections.of(userId);
  if (!pulse) throw new NotConnected('Pulse');
  if (links.length === 0) throw new NotConnected('GitHub');
  return { pulse, links };
}

async function appOf(connections: Options['connections']) {
  const app = await connections.gitHubApp();
  if (!app) throw new NotConnected('GitHub');
  return app;
}
