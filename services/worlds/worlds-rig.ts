/** For the tests of worlds: people with connections, and a Pulse and a GitHub that answer. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import {
  type Connection,
  type FullConnection,
  type GitHubApp,
  type GitHubLink,
  NotConnected,
} from '#contracts/ports/connections.ts';
import { ownerWorlds } from './worlds.ts';

export const PULSE = 'https://pulse.example';
const app: GitHubApp = { id: 7, slug: 'f', clientId: 'c', clientSecret: 's', privateKey: 'k' };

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

const card = (number: number, creator: string) => ({
  id: `card${number}000-0000`,
  title: 'Fix the total',
  description: 'The total is wrong.',
  status: 'NOT_STARTED',
  creator: { id: creator, name: creator },
});

export function rig(connections: Connection[], remoteUrlFor?: (link: GitHubLink) => string) {
  const state = {
    connections,
    app: app as GitHubApp | null,
    token: 'pulse-1',
    now: 0,
    broken: false,
  };
  const asked: string[] = [];
  const prepared: { name: string; remoteUrl: string; packageJson: string | null }[] = [];

  const fetch = async (url: unknown, request?: RequestInit) => {
    asked.push(`${String(url)} ${new Headers(request?.headers).get('authorization')}`);
    if (String(url).startsWith('https://api.github.com/')) {
      const content = Buffer.from('{}').toString('base64');
      return Response.json({ type: 'file', encoding: 'base64', content, sha: 'a1' });
    }
    return Response.json({ items: [card(1, 'pulse-ana'), card(2, 'pulse-stranger')] });
  };

  const of = async (userId: string) =>
    state.connections.find((each) => each.userId === userId) ?? {
      userId,
      pulse: null,
      github: null,
    };
  const worlds = ownerWorlds({
    connections: {
      of,
      complete: async () =>
        state.connections.filter((each): each is FullConnection => !!each.pulse && !!each.github),
      pulseToken: async (userId) => {
        if (!(await of(userId)).pulse) throw new NotConnected('Pulse');
        return state.token;
      },
      gitHubApp: async () => state.app,
    },
    gitHub: { repoToken: async ({ id }, { repo }) => `login-${id}-${repo}` },
    people: {
      list: async () => ['ana', 'ben'].map((id) => ({ id, email: `${id}@shop.example` })),
    },
    profileFor: async ({ name, remoteUrl, readFile }) => {
      if (state.broken) throw new Error('no install');
      prepared.push({ name, remoteUrl, packageJson: await readFile('package.json') });
      return { name, remoteUrl } as RepoProfile;
    },
    now: () => state.now,
    fetch,
    remoteUrlFor,
  });
  return { worlds, state, asked, prepared };
}
