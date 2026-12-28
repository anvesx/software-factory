/** Connections and outside-system stand-ins for the worlds tests. */
import type {
  Connection,
  FullConnection,
  GitHubApp,
} from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';

export const app: GitHubApp = {
  id: 7,
  slug: 'f',
  clientId: 'c',
  clientSecret: 's',
  privateKey: 'k',
};

type Changes = { url?: string; repo?: string; projectId?: string };

export function connected(userId: string, changes: Changes = {}) {
  const { url = 'https://pulse.example', repo = 'shop', projectId = 'p1' } = changes;
  const pulse = {
    url,
    projectId,
    projectName: 'Shop',
    personId: `pulse-${userId}`,
    personName: userId,
  };
  const github = { installationId: 1, repositoryId: 2, owner: 'ana', repo, parentBranch: 'main' };
  return { userId, pulse, repos: [github] } satisfies FullConnection;
}

export type RigState = {
  connections: Connection[];
  app: GitHubApp | null;
  token: string;
  now: number;
  broken: boolean;
};

export function rigConnections(state: RigState) {
  const of = async (userId: string) =>
    state.connections.find((each) => each.userId === userId) ?? {
      userId,
      pulse: null,
      repos: [],
    };
  return {
    of,
    complete: async () =>
      state.connections.filter(
        (each): each is FullConnection => !!each.pulse && each.repos.length > 0,
      ),
    pulseToken: async (userId: string) => {
      if (!(await of(userId)).pulse) throw new NotConnected('Pulse');
      return state.token;
    },
    gitHubApp: async () => state.app,
  };
}

export function rigFetch(asked: string[]) {
  return async (url: unknown, request?: RequestInit) => {
    asked.push(`${String(url)} ${new Headers(request?.headers).get('authorization')}`);
    if (String(url).startsWith('https://api.github.com/')) {
      const content = Buffer.from('{}').toString('base64');
      return Response.json({ type: 'file', encoding: 'base64', content, sha: 'a1' });
    }
    return Response.json({ items: [card(1, 'pulse-ana'), card(2, 'pulse-stranger')] });
  };
}

function card(number: number, creator: string) {
  return {
    id: `card${number}000-0000`,
    title: 'Fix the total',
    description: 'The total is wrong.',
    status: 'NOT_STARTED',
    creator: { id: creator, name: creator },
  };
}
