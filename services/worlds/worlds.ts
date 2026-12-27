/** Each person's runs use that person's own Pulse board and GitHub repo. */
import type { ConnectionStore, FullConnection } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { Board, PeopleList } from './boards.ts';
import { boards } from './boards.ts';
import type { RepoOptions, RepoWorld } from './repos.ts';
import { repoName, repos } from './repos.ts';

export type Worlds = {
  /** The person's cards. Needs only Pulse, so it works before GitHub is connected. */
  tickets(userId: string): Promise<Board>;
  /** Cheap: for listing cards and starting a run. */
  board(userId: string): Promise<{ tickets: Board; repo: { name: string } }>;
  /** Everything the steps of this person's run need. */
  full(userId: string): Promise<{ tickets: Board } & RepoWorld>;
};

type Options = Omit<RepoOptions, 'fetch'> & {
  connections: Pick<ConnectionStore, 'of' | 'complete' | 'pulseToken' | 'gitHubApp'>;
  people: PeopleList;
  fetch?: typeof globalThis.fetch | undefined;
};

export function ownerWorlds(options: Options): Worlds {
  const { connections, fetch = globalThis.fetch } = options;
  const boardOf = boards({ ...options, fetch });
  const repoOf = repos({ ...options, fetch });

  async function tickets(userId: string) {
    const { pulse } = await connections.of(userId);
    if (!pulse) throw new NotConnected('Pulse');
    return boardOf(userId, pulse);
  }

  async function linksOf(userId: string): Promise<FullConnection> {
    const { pulse, github } = await connections.of(userId);
    if (!pulse) throw new NotConnected('Pulse');
    if (!github) throw new NotConnected('GitHub');
    return { userId, pulse, github };
  }

  async function board(userId: string) {
    const { pulse, github } = await linksOf(userId);
    return { tickets: await boardOf(userId, pulse), repo: { name: repoName(github) } };
  }

  async function full(userId: string) {
    const { pulse, github } = await linksOf(userId);
    const app = await connections.gitHubApp();
    if (!app) throw new NotConnected('GitHub');
    const tickets = await boardOf(userId, pulse);
    return { tickets, ...(await repoOf(userId, app, github)) };
  }

  return { tickets, board, full };
}
