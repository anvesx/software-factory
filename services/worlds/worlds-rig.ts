/** Worlds over a stand-in Pulse and GitHub, which note what they were asked. */
import type { Connection } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { sampleRepo } from '#packages/test-kit/samples.ts';
import type { RigState } from './sample-connections.ts';
import { app, rigConnections, rigFetch } from './sample-connections.ts';
import { ownerWorlds } from './worlds.ts';

type Prepared = { name: string; remoteUrl: string; packageJson: string | null };

export function rig(connections: Connection[], remoteUrlFor?: (link: GitHubLink) => string) {
  const state: RigState = {
    connections,
    app,
    token: 'pulse-1',
    now: 0,
    broken: false,
  };
  const asked: string[] = [];
  const prepared: Prepared[] = [];
  const worlds = makeOwnerWorlds({ state, asked, prepared, remoteUrlFor });
  return { worlds, state, asked, prepared };
}

function makeOwnerWorlds(parts: {
  state: RigState;
  asked: string[];
  prepared: Prepared[];
  remoteUrlFor: ((link: GitHubLink) => string) | undefined;
}) {
  const { state, asked, prepared, remoteUrlFor } = parts;
  return ownerWorlds({
    connections: rigConnections(state),
    gitHub: {
      repoToken: async ({ id }, { repo }) => `login-${id}-${repo}`,
      branchExists: async (_app, { repo }, branch) => {
        asked.push(`branch ${repo} ${branch}`);
        return branch === 'main';
      },
    },
    people: {
      list: async () => ['ana', 'ben'].map((id) => ({ id, email: `${id}@shop.example` })),
    },
    profileFor: async ({ name, remoteUrl, readFile }) => {
      if (state.broken) throw new Error('no install');
      prepared.push({ name, remoteUrl, packageJson: await readFile('package.json') });
      return sampleRepo({ name, remoteUrl });
    },
    now: () => state.now,
    fetch: rigFetch(asked),
    ...(remoteUrlFor ? { remoteUrlFor } : {}),
  });
}

export function runOf(ownerId: string) {
  return { ownerId, repo: 'ana/shop', repositoryId: 2, parentBranch: 'main' };
}
